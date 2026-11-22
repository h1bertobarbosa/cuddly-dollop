<script setup lang="ts">
import { onBeforeMount } from 'vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
onBeforeMount(() => auth.restore())
</script>

<template>
  <RouterView />
</template>
