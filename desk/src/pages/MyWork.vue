<template>
  <div>
    <LayoutHeader>
      <template #left-header>
        <div class="text-lg font-medium text-gray-900">My Work</div>
      </template>
      <template #right-header />
    </LayoutHeader>
    <div class="mx-5 mt-4">
      <div v-if="loading" class="flex items-center justify-center py-16">
        <Spinner class="h-5 w-5 text-gray-400" />
      </div>
      <div v-else-if="!items.length" class="flex flex-col items-center justify-center py-16 text-gray-500">
        <component :is="LucideInbox" class="mb-3 h-10 w-10 text-gray-300" />
        <p class="text-lg font-medium">No active work items</p>
        <p class="mt-1 text-sm">Tasks, tickets, and deals assigned to you will appear here.</p>
      </div>
      <div v-else>
        <!-- Summary badges -->
        <div class="mb-5 flex flex-wrap gap-2">
          <Badge
            v-for="(count, hint) in counts"
            :key="hint"
            :label="`${hintLabel(hint)}: ${count}`"
            :theme="hintTheme(hint)"
            variant="subtle"
            size="lg"
          />
        </div>

        <!-- Action groups -->
        <div v-for="group in groupedItems" :key="group.hint" class="mb-6">
          <h3 class="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">
            {{ hintLabel(group.hint) }}
          </h3>
          <div class="space-y-1">
            <a
              v-for="item in group.items"
              :key="`${item.doctype}-${item.name}`"
              :href="itemRoute(item)"
              class="flex items-center gap-3 rounded-lg border border-gray-100 bg-white px-4 py-3 transition hover:border-gray-200 hover:shadow-sm"
            >
              <!-- Doctype indicator -->
              <div
                class="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md text-xs font-bold"
                :class="doctypeStyle(item.doctype)"
              >
                {{ doctypeIcon(item.doctype) }}
              </div>
              <!-- Content -->
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2">
                  <span class="truncate text-sm font-medium text-gray-900">{{ item.title }}</span>
                  <Badge
                    v-if="item.status"
                    :label="item.status"
                    :theme="statusTheme(item)"
                    variant="subtle"
                    size="sm"
                  />
                  <Badge
                    v-if="item.priority"
                    :label="item.priority"
                    theme="gray"
                    variant="outline"
                    size="sm"
                  />
                </div>
                <div class="mt-0.5 flex items-center gap-2 text-xs text-gray-500">
                  <span>{{ friendlyDoctype(item.doctype) }}</span>
                  <span>&middot;</span>
                  <span>{{ item.name }}</span>
                  <span>&middot;</span>
                  <span>{{ timeAgo(item.modified) }}</span>
                </div>
              </div>
              <!-- Arrow -->
              <component :is="LucideArrowRight" class="h-4 w-4 flex-shrink-0 text-gray-300" />
            </a>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue"
import { Badge, Spinner, createResource } from "frappe-ui"
import { LayoutHeader } from "@/components"
import LucideInbox from "~icons/lucide/inbox"
import LucideArrowRight from "~icons/lucide/arrow-right"

const loading = ref(true)
const items = ref<any[]>([])
const counts = ref<Record<string, number>>({})

const myWorkResource = createResource({
  url: "ops_maturity.my_work.get_my_work",
  params: { include_done: 0, limit: 50 },
  auto: true,
  onSuccess(data: any) {
    items.value = data.items || []
    counts.value = data.counts || {}
    loading.value = false
  },
  onError() {
    loading.value = false
  },
})

const HINT_ORDER = ["new", "active", "todo", "waiting", "backlog"]

const groupedItems = computed(() => {
  const groups: Record<string, any[]> = {}
  for (const item of items.value) {
    const hint = item.action_hint || "active"
    if (!groups[hint]) groups[hint] = []
    groups[hint].push(item)
  }
  return HINT_ORDER
    .filter((h) => groups[h]?.length)
    .map((hint) => ({ hint, items: groups[hint] }))
})

function hintLabel(hint: string): string {
  const labels: Record<string, string> = {
    new: "Needs Attention",
    active: "In Progress",
    todo: "To Do",
    waiting: "Waiting",
    backlog: "Backlog",
    done: "Done",
  }
  return labels[hint] || hint
}

function hintTheme(hint: string): string {
  const themes: Record<string, string> = {
    new: "orange",
    active: "blue",
    todo: "gray",
    waiting: "yellow",
    backlog: "gray",
    done: "green",
  }
  return themes[hint] || "gray"
}

function doctypeIcon(doctype: string): string {
  const icons: Record<string, string> = {
    "GP Task": "T",
    "HD Ticket": "#",
    "CRM Deal": "D",
  }
  return icons[doctype] || "?"
}

function doctypeStyle(doctype: string): string {
  const styles: Record<string, string> = {
    "GP Task": "bg-blue-50 text-blue-700",
    "HD Ticket": "bg-orange-50 text-orange-700",
    "CRM Deal": "bg-green-50 text-green-700",
  }
  return styles[doctype] || "bg-gray-50 text-gray-600"
}

function friendlyDoctype(doctype: string): string {
  const names: Record<string, string> = {
    "GP Task": "Task",
    "HD Ticket": "Ticket",
    "CRM Deal": "Deal",
  }
  return names[doctype] || doctype
}

function statusTheme(item: any): string {
  const hint = item.action_hint || ""
  if (hint === "new") return "orange"
  if (hint === "active") return "blue"
  if (hint === "done") return "green"
  if (hint === "waiting") return "yellow"
  return "gray"
}

function itemRoute(item: any): string {
  const ri = item.route_info
  if (ri?.app_route) return ri.app_route
  return `/app/${item.doctype.replace(/ /g, "-").toLowerCase()}/${item.name}`
}

function timeAgo(dt: string): string {
  if (!dt) return ""
  const now = new Date()
  const then = new Date(dt)
  const diffMs = now.getTime() - then.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  if (diffMins < 1) return "just now"
  if (diffMins < 60) return `${diffMins}m ago`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  const diffDays = Math.floor(diffHours / 24)
  return `${diffDays}d ago`
}
</script>
