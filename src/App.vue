<template>
  <div class="app-root" :class="{ 'app-root--auth': isAuthPage }">
    <header v-if="!isAuthPage" class="top-bar">
      <button
        class="icon-button top-bar__menu"
        type="button"
        aria-label="Otevřít menu"
        @click="sidebarOpen = !sidebarOpen"
      >
        <AppIcon name="menu" :size="20" />
      </button>

      <div class="top-bar__brand">
        <div class="top-bar__logo">
          <AppIcon name="notes" :size="18" />
        </div>
        <span class="top-bar__title">MyKeep</span>
      </div>

      <div class="search-wrapper">
        <div class="search-input-wrap">
          <AppIcon name="search" :size="18" />
          <input
            v-model="search"
            type="search"
            placeholder="Hledat v poznámkách…"
            class="search-input"
            aria-label="Hledat v poznámkách"
          />
        </div>
      </div>

      <div class="top-bar__actions">
        <button
          class="icon-button"
          type="button"
          :aria-label="isDark ? 'Světlý režim' : 'Tmavý režim'"
          @click="onToggleTheme"
        >
          <AppIcon :name="isDark ? 'sun' : 'moon'" :size="20" />
        </button>

        <div style="position: relative">
          <button class="avatar-button" type="button" @click.stop="toggleProfileMenu">
            {{ initial }}
          </button>
          <div v-if="showProfile" class="profile-menu">
            <div class="profile-menu__header">
              <div class="profile-menu__label">Profil</div>
              <div class="profile-menu__email">
                {{ auth.userEmail || 'Nepřihlášený uživatel' }}
              </div>
            </div>
            <button
              v-if="auth.isAuthenticated"
              class="profile-menu__item profile-menu__item--danger"
              type="button"
              @click="logout"
            >
              <AppIcon name="logout" :size="18" />
              Odhlásit se
            </button>
            <button v-else class="profile-menu__item" type="button" @click="goAuth">
              Přihlásit se / Registrace
            </button>
          </div>
        </div>
      </div>
    </header>

    <router-view :search-query="search" :sidebar-open="sidebarOpen" @close-sidebar="sidebarOpen = false" />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AppIcon from './components/AppIcon.vue';
import { toggleTheme } from './theme';
import { useAuthStore } from './stores/auth';

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();
const search = ref('');
const showProfile = ref(false);
const sidebarOpen = ref(false);
const isDark = ref(document.documentElement.classList.contains('dark'));

const isAuthPage = computed(() => route.path === '/auth');

const initial = computed(() => {
  if (auth.userEmail) {
    return auth.userEmail[0]?.toUpperCase() ?? '•';
  }
  return '•';
});

function goAuth() {
  showProfile.value = false;
  router.push('/auth');
}

function onToggleTheme() {
  toggleTheme();
  isDark.value = document.documentElement.classList.contains('dark');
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
  if (!target.closest('.profile-menu') && !target.closest('.avatar-button')) {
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
