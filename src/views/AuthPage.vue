<template>
  <main class="auth-shell">
    <h1>MyKeep</h1>
    <p class="hint">Přihlaste se nebo si založte účet pro synchronizaci poznámek.</p>

    <form @submit.prevent="onSubmit">
      <div class="field">
        <label for="email">Email</label>
        <input id="email" v-model="email" type="email" required autocomplete="email" />
      </div>
      <div class="field">
        <label for="password">Heslo</label>
        <input
          id="password"
          v-model="password"
          type="password"
          required
          minlength="6"
          autocomplete="current-password"
        />
      </div>

      <button class="primary-button" type="submit" :disabled="auth.loading">
        {{ mode === 'signin' ? 'Přihlásit se' : 'Vytvořit účet' }}
      </button>
    </form>

    <p v-if="auth.error" class="hint" style="color: #d93025; margin-top: 8px">
      {{ auth.error }}
    </p>

    <div style="margin-top: 12px; display: flex; justify-content: space-between; align-items: center">
      <button class="text-button" type="button" @click="toggleMode">
        {{ mode === 'signin' ? 'Nemáte účet? Registrujte se.' : 'Máte účet? Přihlaste se.' }}
      </button>
      <button v-if="auth.isAuthenticated" class="text-button" type="button" @click="logout">
        Odhlásit se
      </button>
    </div>
  </main>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';
import { useNotesStore } from '../stores/notes';

const router = useRouter();
const auth = useAuthStore();
const notes = useNotesStore();

const email = ref('');
const password = ref('');
const mode = ref<'signin' | 'signup'>('signin');

onMounted(async () => {
  await auth.init();
  if (auth.isAuthenticated) {
    await notes.init();
    router.replace('/');
  }
});

function toggleMode() {
  mode.value = mode.value === 'signin' ? 'signup' : 'signin';
}

async function onSubmit() {
  if (mode.value === 'signin') {
    await auth.signIn(email.value, password.value);
  } else {
    await auth.signUp(email.value, password.value);
  }
  if (auth.isAuthenticated) {
    await notes.init();
    router.replace('/');
  }
}

async function logout() {
  await auth.signOut();
}
</script>

