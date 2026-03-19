<template>
  <div class="h-full overflow-y-auto px-5 py-3">
    <!-- Loading -->
    <div v-if="workContext.loading" class="text-sm text-ink-gray-4">
      Loading related work...
    </div>

    <!-- Empty state -->
    <div
      v-else-if="!relatedItems.length && !timelineEvents.length"
      class="text-sm text-ink-gray-4"
    >
      No related work found
    </div>

    <template v-else>
      <!-- Related Work -->
      <div v-if="relatedItems.length" class="mb-4">
        <h3 class="text-xs font-medium text-ink-gray-5 uppercase tracking-wider mb-2">
          Related Work
        </h3>
        <div class="space-y-1.5">
          <a
            v-for="item in relatedItems"
            :key="item.key"
            :href="item.href"
            class="block rounded border border-outline-gray-2 px-2.5 py-2 hover:border-outline-gray-3 hover:shadow-sm transition-all"
          >
            <div class="flex items-center gap-1.5 mb-0.5">
              <span class="text-[10px] font-medium text-ink-gray-4 uppercase">
                {{ item.typeLabel }}
              </span>
              <span
                v-if="item.status"
                class="text-[10px] px-1 rounded bg-surface-gray-2 text-ink-gray-5"
              >
                {{ item.status }}
              </span>
            </div>
            <div class="text-sm text-ink-gray-8 truncate">{{ item.title }}</div>
            <div v-if="item.via" class="text-[11px] text-ink-gray-4 mt-0.5 truncate">
              via {{ item.via }}
            </div>
          </a>
        </div>
      </div>

      <!-- Recent Activity -->
      <div v-if="timelineEvents.length">
        <h3 class="text-xs font-medium text-ink-gray-5 uppercase tracking-wider mb-2">
          Recent Activity
        </h3>
        <div class="space-y-2">
          <div
            v-for="event in timelineEvents"
            :key="event.id"
            class="flex gap-2 items-start"
          >
            <div
              class="mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0"
              :class="event.type.startsWith('relationship') ? 'bg-blue-400' : 'bg-green-400'"
            />
            <div class="min-w-0 flex-1">
              <div class="text-sm text-ink-gray-7 leading-snug">
                {{ event.summary }}
              </div>
              <div v-if="event.time" class="text-[11px] text-ink-gray-4 mt-0.5">
                {{ event.time }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import {
  useWorkContext,
  friendlyDoctype,
  routeInfoToHref,
} from "@/composables/useOpsMaturity";
import { TicketSymbol } from "@/types";
import { computed, inject } from "vue";
import { dayjs } from "@/dayjs";

const ticket = inject(TicketSymbol);

const workContext = useWorkContext(
  "HD Ticket",
  () => ticket.value?.doc?.name || null
);

const relatedItems = computed(() => {
  const data = workContext.data as any;
  if (!data) return [];

  const seen = new Set<string>();
  const items: any[] = [];

  const addItem = (r: any, via?: string) => {
    const key = `${r.doctype}::${r.name}`;
    if (seen.has(key)) return;
    seen.add(key);
    items.push({
      key,
      title: r.title || r.name,
      typeLabel: friendlyDoctype(r.doctype),
      status: r.status || null,
      href: routeInfoToHref(r.route_info || r.counterparty_route_info),
      via,
    });
  };

  for (const dl of data.direct_links || []) {
    addItem(dl);
  }
  for (const gl of data.graph_links || []) {
    addItem({
      doctype: gl.counterparty_doctype,
      name: gl.counterparty_name,
      title: gl.counterparty_title || gl.counterparty_name,
      route_info: gl.counterparty_route_info,
    });
  }
  for (const r of data.related || []) {
    addItem(r, r.via_title ? `${friendlyDoctype(r.via_doctype)}: ${r.via_title}` : undefined);
  }

  return items;
});

function eventSummary(e: any): string {
  if (e.summary) return e.summary;

  // relationship events
  if (e.type === "relationship_created" && e.counterparty_doctype) {
    const label = friendlyDoctype(e.counterparty_doctype);
    return `Linked to ${label} ${e.counterparty_name || ""}`.trim();
  }

  // sync / notification events
  if (e.event_type) {
    const parts = e.event_type.split(".");
    const action = (parts[parts.length - 1] || "").replace(/_/g, " ");
    if (action) {
      const prefix = e.direction === "Outbound" ? "Notified" : "";
      return prefix ? `${prefix}: ${action}` : action.charAt(0).toUpperCase() + action.slice(1);
    }
  }

  return e.type === "sync_event" ? "Sync event" : "Activity";
}

const timelineEvents = computed(() => {
  const data = workContext.data as any;
  if (!data?.timeline) return [];
  return data.timeline.slice(0, 5).map((e: any, i: number) => ({
    id: e.id || `tl-${i}`,
    type: e.type,
    summary: eventSummary(e),
    time: e.timestamp ? dayjs(e.timestamp).fromNow() : null,
  }));
});
</script>
