(() => {
    'use strict';

    const form = document.querySelector('#loginForm');
    const password = document.querySelector('#password');
    const toggle = document.querySelector('#togglePassword');
    const submit = document.querySelector('#loginSubmit');
    const status = document.querySelector('#loginStatus');

    toggle.addEventListener('click', () => {
        const revealing = password.type === 'password';
        password.type = revealing ? 'text' : 'password';
        toggle.setAttribute('aria-label', revealing ? 'Hide password' : 'Show password');
        toggle.setAttribute('aria-pressed', String(revealing));
        toggle.querySelector('i').className = revealing ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye';
    });

    const username = document.querySelector('#username');
    const capsHint = document.querySelector('#capsHint');

    // Caps Lock warning
    ['keydown', 'keyup'].forEach(type => password.addEventListener(type, e => {
        if (e.getModifierState) capsHint.hidden = !e.getModifierState('CapsLock');
    }));
    password.addEventListener('blur', () => { capsHint.hidden = true; });

    username.addEventListener('input', () => username.setCustomValidity(''));

    // reset the button when the user comes back with the Back button
    window.addEventListener('pageshow', e => {
        if (!e.persisted) return;
        submit.disabled = false;
        submit.querySelector('span').textContent = 'Continue to workspace';
        submit.querySelector('i').className = 'fa-solid fa-arrow-right';
        status.textContent = '';
    });

    form.addEventListener('submit', event => {
        event.preventDefault();
        username.setCustomValidity(username.value.trim() ? '' : 'Please enter your username.');
        if (!form.reportValidity()) return;

        try {
            sessionStorage.setItem('st-erp-demo-session', '1');
        } catch (error) {
            console.error('Unable to start demo session:', error);
            status.textContent = 'Unable to start a demo session in this browser. Check your browser storage settings.';
            return;
        }

        submit.disabled = true;
        submit.querySelector('span').textContent = 'Opening workspace…';
        submit.querySelector('i').className = 'fa-solid fa-spinner fa-spin';
        status.textContent = 'Demo sign-in complete. Redirecting to the workspace.';
        window.setTimeout(() => {
            window.location.assign('index.html');
        }, 450);
    });
})();
