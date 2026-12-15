<script setup lang="ts">
/**
 * SidebarMenu.vue — Sidebar responsiva.
 * Em lg+ mostra a Sidebar fixa; abaixo disso vira uma gaveta aberta por um
 * botão "Menu do manual" e fecha ao trocar de rota.
 */

import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import Sidebar from './Sidebar.vue'

withDefaults(defineProps<{ atual?: string }>(), { atual: '' })

const route = useRoute()
const open  = ref(false)
watch(() => route.fullPath, () => { open.value = false })
</script>

<template>
  <div class="w-full lg:w-auto">
    <button
      type="button"
      class="lg:hidden w-full mt-4 flex items-center justify-between h-11 px-4 border border-border-strong bg-bg-default text-fg-default font-mono text-[13px] font-bold tracking-[2px] uppercase cursor-pointer"
      :aria-expanded="open"
      aria-controls="menu-secoes"
      @click="open = !open"
    >
      <span>Menu do manual</span>
      <span aria-hidden="true">{{ open ? '−' : '+' }}</span>
    </button>

    <div id="menu-secoes" class="mt-2 lg:mt-0" :class="open ? 'block' : 'hidden lg:block'">
      <Sidebar :atual="atual" />
    </div>
  </div>
</template>
