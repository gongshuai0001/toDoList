<template>
  <v-app>
    <router-view v-if="route.name === 'login'" />
    <AppShell v-else />
  </v-app>
</template>

<script setup>
import { useRoute } from 'vue-router'
import AppShell from '@/components/layout/AppShell.vue'

const route = useRoute()
</script>
