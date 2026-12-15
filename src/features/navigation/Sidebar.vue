<script setup lang="ts">
/**
 * Sidebar.vue — Menu lateral do manual.
 * Convertido de Sidebar.dc.html.
 *
 * Props:
 *   atual — label da página atual (fallback; o item ativo é derivado da rota)
 */

import { useRoute } from 'vue-router'

interface SidebarItem {
  t:    string
  href: string
}

interface SidebarSection {
  label: string
  /** Cor CSS do eyebrow label */
  c:     string
  items: SidebarItem[]
}

withDefaults(defineProps<{ atual?: string }>(), {
  atual: '',
})

const route = useRoute()

const NAV: SidebarSection[] = [
  {
    label: 'Parte 1 · UFABC',
    c: '#006633',
    items: [
      { t: 'Campi e cursos',              href: '/ufabc/campi'     },
      { t: 'Matrícula e ajustes',         href: '/ufabc/matricula' },
      { t: 'Avaliação e coeficientes',    href: '/ufabc/avaliacao' },
      { t: 'Projetos e oportunidades',    href: '/ufabc/projetos'  },
    ],
  },
  {
    label: 'Parte 2 · BC&T',
    c: '#0E1726',
    items: [
      { t: 'O que é o BC&T',               href: '/bct/sobre'                          },
      { t: 'Matriz curricular',            href: '/bct/matriz'                         },
      { t: 'Quadrimestre ideal',           href: '/bct/matriz#quadrimestre-ideal'      },
      { t: 'Reprovações',                  href: '/bct/matriz#reprovacoes'             },
      { t: 'Extensão e formação complementar', href: '/bct/extensao'                   },
      { t: 'Conclusão e curso específico', href: '/bct/extensao#conclusao-de-curso'    },
    ],
  },
  {
    label: 'Parte 3 · BCC',
    c: '#006E95',
    items: [
      { t: 'O que é o BCC',             href: '/bcc/sobre'                                     },
      { t: 'Grade curricular',          href: '/bcc/grade'                                     },
      { t: 'Diferenças entre os PPCs',  href: '/bcc/ppc'                                       },
      { t: 'Estágio',                   href: '/bcc/sobre#estagio'                             },
      { t: 'PGC / TCC',                 href: '/bcc/sobre#pgc-tcc-projeto-de-conclusao-de-curso' },
      { t: 'Conclusão do curso',        href: '/bcc/sobre#conclusao-do-curso'                  },
    ],
  },
]

function linkClass(item: SidebarItem, atual: string): string {
  // Ativo quando a rota (sem âncora) bate com a página atual; o label
  // `atual` continua aceito para páginas que ainda não estão no NAV.
  const active = item.href.includes('#')
    ? false
    : item.href === route.path || item.t === atual
  const base = 'block py-1.5 px-[14px] -ml-px no-underline border-l-2 text-[14px]'
  return active
    ? `${base} text-fg-default font-semibold border-brand-azul bg-bg-azul-soft`
    : `${base} text-fg-muted font-normal border-transparent bg-transparent hover:text-fg-default`
}
</script>

<template>
  <nav
    aria-label="Seções do manual"
    class="w-full lg:w-[260px] pt-2 pb-6 lg:py-10 font-sans text-[14px] leading-[1.5] text-fg-default box-border shrink-0"
  >
    <div
      v-for="sec in NAV"
      :key="sec.label"
      class="mb-7"
    >
      <!-- Eyebrow label da seção -->
      <p
        class="m-0 mb-2 font-mono text-[12px] font-bold tracking-[3px] uppercase"
        :style="{ color: sec.c }"
      >
        {{ sec.label }}
      </p>

      <!-- Lista de páginas -->
      <ul class="list-none m-0 p-0 border-l-2 border-border-subtle">
        <li v-for="item in sec.items" :key="item.t">
          <!-- Usar <a> para hrefs com '#', RouterLink para rotas reais -->
          <RouterLink
            v-if="!item.href.startsWith('#')"
            :to="item.href"
            :class="linkClass(item, atual)"
          >
            {{ item.t }}
          </RouterLink>
          <a
            v-else
            :href="item.href"
            :class="linkClass(item, atual)"
          >
            {{ item.t }}
          </a>
        </li>
      </ul>
    </div>
  </nav>
</template>
