import { supabase } from './supabaseClient.js';

const form = document.querySelector('[data-auth-form]');
if (form) {
  const message = form.querySelector('[data-auth-message]');
  const submit = form.querySelector('button[type="submit"]');
  const showMessage = (text, error = false) => {
    message.textContent = text;
    message.classList.remove('hidden');
    message.classList.toggle('account-error', error);
  };

  form.addEventListener('submit', async event => {
    event.preventDefault();
    submit.disabled = true;
    submit.textContent = form.dataset.authForm === 'signup' ? 'Membuat akun…' : 'Memeriksa…';
    message.classList.add('hidden');

    const values = new FormData(form);
    const email = String(values.get('email')).trim();
    const password = String(values.get('password'));

    try {
      if (form.dataset.authForm === 'signup') {
        const name = String(values.get('name')).trim();
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: name },
            emailRedirectTo: new URL('profile.html', location.href).href
          }
        });
        if (error) throw error;
        if (data.session) {
          location.assign('profile.html');
          return;
        }
        showMessage('Pendaftaran berhasil. Cek email untuk konfirmasi akun, lalu login.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        location.assign('profile.html');
        return;
      }
    } catch (error) {
      showMessage(error.message || 'Autentikasi gagal. Coba lagi.', true);
    } finally {
      submit.disabled = false;
      submit.textContent = form.dataset.authForm === 'signup' ? 'Buat akun' : 'Login';
    }
  });
}

const profileEmpty = document.querySelector('[data-profile-empty]');
const profileUser = document.querySelector('[data-profile-user]');
if (profileEmpty && profileUser) {
  const profileMessage = document.querySelector('[data-profile-message]');
  const showProfileMessage = text => {
    profileMessage.textContent = text;
    profileMessage.classList.remove('hidden');
  };

  try {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    if (!sessionData.session) {
      profileEmpty.classList.remove('hidden');
    } else {
      const { data, error } = await supabase.auth.getUser();
      if (error) throw error;
      const user = data.user;
      if (!user) throw new Error('Sesi akun tidak berisi data pengguna.');
      document.querySelector('[data-profile-name]').textContent = user.user_metadata.full_name || 'Akun Naviswara';
      document.querySelector('[data-profile-email]').textContent = user.email || '';
      profileEmpty.classList.add('hidden');
      profileUser.classList.remove('hidden');
    }
  } catch (error) {
    profileEmpty.classList.remove('hidden');
    showProfileMessage(error.message || 'Tidak dapat memuat sesi akun.');
  }

  document.querySelector('[data-sign-out]').addEventListener('click', async event => {
    const button = event.currentTarget;
    button.disabled = true;
    const { error } = await supabase.auth.signOut();
    if (error) {
      button.disabled = false;
      showProfileMessage(error.message || 'Logout gagal. Coba lagi.');
      return;
    }
    location.assign('login.html');
  });
}
