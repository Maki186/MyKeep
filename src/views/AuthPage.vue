<template>
  <main class="auth-page auth-page--standalone">
    <div class="auth-shell">
      <div class="auth-shell__brand">
        <div class="auth-shell__logo">
          <AppIcon name="notes" :size="24" />
        </div>
        <h1>MyKeep</h1>
      </div>

      <p class="auth-shell__subtitle">
        {{
          mode === 'signin'
            ? 'Přihlaste se a mějte své poznámky vždy po ruce.'
            : 'Vytvořte si účet a začněte si psát poznámky na digitální nástěnku.'
        }}
      </p>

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

      <p v-if="auth.error" class="hint hint--error" style="margin-top: 12px">
        {{ auth.error }}
      </p>

      <div class="auth-shell__footer">
        <button class="text-button" type="button" @click="toggleMode">
          {{ mode === 'signin' ? 'Nemáte účet? Registrujte se' : 'Máte účet? Přihlaste se' }}
        </button>
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import AppIcon from '../components/AppIcon.vue';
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
  auth.error = null;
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
</script>
