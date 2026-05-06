
let authRedirecting = false;

export function forceLogoutToLogin(message = 'Session expired. Please login again.') {
    redirectToLogin(message);
}

function redirectToLogin(message = 'Session expired. Please login again.') {
    if (authRedirecting) return;
    authRedirecting = true;
    try {
        localStorage.removeItem('hardware_token');
        localStorage.removeItem('hardware_user');
        sessionStorage.clear();
        window.dispatchEvent(new CustomEvent('hardware-auth-expired', { detail: { message } }));
        if (window.location.pathname !== '/login') {
            window.location.replace('/login');
        } else {
            window.history.replaceState({}, '', '/login');
        }
    } catch (_) {
        window.location.replace('/login');
    }
}

function isExpiredResponse(status, data = {}) {
    const text = String(data.message || data.error || '').toLowerCase();
    return status === 401 || status === 403 || status === 419 || text.includes('unauthenticated') || text.includes('unauthorized') || text.includes('token expired') || text.includes('csrf token mismatch') || text.includes('permission denied');
}
export async function api(path, options = {}) {
    const token = localStorage.getItem('hardware_token');
    const isFormData = options.body instanceof FormData;

    const response = await fetch(path, {
        ...options,
        headers: {
            Accept: 'application/json',
            ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(options.headers || {}),
        },
    });

    const text = await response.text();
    let data = {};

    try {
        data = text ? JSON.parse(text) : {};
    } catch (_) {
        data = { message: text || 'Unexpected server response.' };
    }

    if (!response.ok) {
        const message = data.message || Object.values(data.errors || {}).flat()[0] || 'Something went wrong.';
        if (isExpiredResponse(response.status, data)) redirectToLogin('Session expired. Please login again.');
        throw new Error(message);
    }

    return data;
}

export async function apiBlob(path, options = {}) {
    const token = localStorage.getItem('hardware_token');
    const response = await fetch(path, {
        ...options,
        headers: {
            Accept: options.accept || 'application/octet-stream',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(options.headers || {}),
        },
    });

    if (!response.ok) {
        const text = await response.text();
        let message = text || 'File request failed.';
        let data = {};
        try {
            data = JSON.parse(text);
            message = data.message || Object.values(data.errors || {}).flat()[0] || message;
        } catch (_) {}
        if (isExpiredResponse(response.status, data)) redirectToLogin('Session expired. Please login again.');
        throw new Error(message);
    }

    return response.blob();
}

export async function downloadApiFile(path, filename) {
    const blob = await apiBlob(path);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename || 'download';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
}

export async function openApiHtml(path) {
    const token = localStorage.getItem('hardware_token');
    const response = await fetch(path, {
        headers: {
            Accept: 'text/html',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
    });

    if (!response.ok) {
        const text = await response.text();
        if (response.status === 401 || response.status === 419) redirectToLogin('Session expired. Please login again.');
        throw new Error(text || 'Unable to open print page.');
    }

    const html = await response.text();
    const popup = window.open('', '_blank', 'noopener,noreferrer');
    if (!popup) throw new Error('Popup blocked. Please allow popups for this site.');
    popup.document.open();
    popup.document.write(html);
    popup.document.close();
}
