<template>
  <div class="app-root">
    <header class="top-bar">
      <div class="title">MyKeep</div>
      <div class="search-wrapper">
        <input
          v-model="search"
          type="search"
          placeholder="Hledat v poznámkách"
          class="search-input"
        />
      </div>
      <button class="icon-button" @click="onToggleTheme" aria-label="Přepnout téma">
        🌓
      </button>
      <div style="position: relative">
        <button class="avatar-button" @click="toggleProfileMenu">
          {{ initial }}
        </button>
        <div
          v-if="showProfile"
          style="
            position: absolute;
            right: 0;
            margin-top: 8px;
            min-width: 220px;
            padding: 12px;
            border-radius: 12px;
            background: var(--surface);
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
            z-index: 30;
          "
        >
          <div style="margin-bottom: 8px; font-size: 0.85rem">
            <div style="font-weight: 600">Profil</div>
            <div style="opacity: 0.8">{{ auth.userEmail || 'Nepřihlášený uživatel' }}</div>
          </div>
          <button
            v-if="auth.isAuthenticated"
            class="primary-button"
            type="button"
            style="width: 100%; margin-bottom: 6px"
            @click="logout"
          >
            Odhlásit se
          </button>
          <button
            v-else
            class="primary-button"
            type="button"
            style="width: 100%; margin-bottom: 6px"
            @click="goAuth"
          >
            Přihlásit se / Registrace
          </button>
        </div>
      </div>
    </header>
    <router-view :search-query="search" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref } from 'vue';
import { useRouter } from 'vue-router';
import { toggleTheme } from './theme';
import { useAuthStore } from './stores/auth';

const router = useRouter();
const auth = useAuthStore();
const search = ref('');
const showProfile = ref(false);

const initial = computed(() => {
  if (auth.userEmail) {
    return auth.userEmail[0]?.toUpperCase() ?? '•';
  }
  return '•';
});

function goAuth() {
  router.push('/auth');
}

function onToggleTheme() {
  toggleTheme();
}

function toggleProfileMenu() {
  showProfile.value = !showProfile.value;
}

async function logout() {
  await auth.signOut();
  showProfile.value = false;
  router.push('/auth');
}

function handleClickOutside(event: MouseEvent) {
  const target = event.target as HTMLElement | null;
  if (!target) return;
  const header = document.querySelector('.top-bar');
  if (header && !header.contains(target)) {
    showProfile.value = false;
  }
}

onMounted(() => {
  window.addEventListener('click', handleClickOutside);
});

onBeforeUnmount(() => {
  window.removeEventListener('click', handleClickOutside);
});
</script>

