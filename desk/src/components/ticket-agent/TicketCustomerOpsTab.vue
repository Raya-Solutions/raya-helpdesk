<template>
  <div class="h-full overflow-y-auto px-5 py-3">
    <div
      class="mb-4 rounded-lg border border-outline-gray-2 bg-white p-3"
      data-helpdesk-incident-command
    >
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="text-xs font-medium uppercase tracking-wider text-ink-gray-5">
            Incident Command
          </div>
          <div class="mt-1 text-sm font-semibold text-ink-gray-9">
            {{ incidentHeadline }}
          </div>
          <div class="mt-1 text-xs text-ink-gray-5">
            {{ incidentSubheadline }}
          </div>
        </div>
        <div class="flex flex-wrap items-center justify-end gap-2">
          <span
            v-if="incidentPhaseLabel"
            data-helpdesk-incident-phase
            class="inline-flex items-center rounded-full px-2 py-1 text-[11px] font-medium"
            :class="incidentPhaseClass"
          >
            {{ incidentPhaseLabel }}
          </span>
          <span
            v-if="incidentSeverityLabel"
            data-helpdesk-incident-severity
            class="inline-flex items-center rounded-full px-2 py-1 text-[11px] font-medium"
            :class="incidentSeverityClass"
          >
            {{ incidentSeverityLabel }}
          </span>
        </div>
      </div>

      <div v-if="incidentLoading && !incidentSummary" class="mt-3 text-sm text-ink-gray-4">
        Loading incident command...
      </div>

      <template v-else-if="incidentDeclared">
        <div class="mt-3 grid gap-2 sm:grid-cols-2">
          <div class="rounded border border-outline-gray-2 bg-surface-gray-1 px-2.5 py-2">
            <div class="text-[11px] uppercase tracking-wider text-ink-gray-4">Commander</div>
            <div class="mt-1 text-sm text-ink-gray-8">
              {{ incidentCommander || "Unassigned" }}
            </div>
          </div>
          <div class="rounded border border-outline-gray-2 bg-surface-gray-1 px-2.5 py-2">
            <div class="text-[11px] uppercase tracking-wider text-ink-gray-4">Declared</div>
            <div class="mt-1 text-sm text-ink-gray-8">
              {{ incidentDeclaredAtLabel || "Awaiting timestamp" }}
            </div>
          </div>
        </div>

        <div class="mt-3 grid gap-2">
          <div class="rounded border border-outline-gray-2 px-2.5 py-2">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-[11px] font-medium uppercase tracking-wider text-ink-gray-4">
                Recovery
              </span>
              <span class="rounded bg-surface-gray-2 px-1.5 py-0.5 text-[11px] text-ink-gray-5">
                {{ incidentRecoveryStatusLabel }}
              </span>
            </div>
            <div class="mt-1 text-sm text-ink-gray-7">
              {{ incidentRecoverySummary }}
            </div>
          </div>

          <div class="rounded border border-outline-gray-2 px-2.5 py-2">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-[11px] font-medium uppercase tracking-wider text-ink-gray-4">
                Rollback
              </span>
              <span class="rounded bg-surface-gray-2 px-1.5 py-0.5 text-[11px] text-ink-gray-5">
                {{ incidentRollbackStatusLabel }}
              </span>
            </div>
            <div class="mt-1 text-sm text-ink-gray-7">
              {{ incidentRollbackSummary }}
            </div>
          </div>

          <div class="rounded border border-outline-gray-2 px-2.5 py-2">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-[11px] font-medium uppercase tracking-wider text-ink-gray-4">
                Customer Communication
              </span>
              <span class="rounded bg-surface-gray-2 px-1.5 py-0.5 text-[11px] text-ink-gray-5">
                {{ incidentCommunicationStatusLabel }}
              </span>
            </div>
            <div class="mt-1 text-sm text-ink-gray-7">
              {{ incidentCommunicationSummary }}
            </div>
          </div>

          <div
            class="rounded border border-outline-gray-2 px-2.5 py-2"
            data-helpdesk-incident-follow-up
          >
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-[11px] font-medium uppercase tracking-wider text-ink-gray-4">
                Post-Incident Follow-Up
              </span>
              <span class="rounded bg-surface-gray-2 px-1.5 py-0.5 text-[11px] text-ink-gray-5">
                {{ incidentFollowUpStatusLabel }}
              </span>
            </div>
            <div class="mt-1 text-sm text-ink-gray-7">
              {{ incidentFollowUpSummary }}
            </div>
            <div v-if="incidentFollowUpDocs.length" class="mt-2 flex flex-wrap gap-2">
              <a
                v-for="doc in incidentFollowUpDocs.slice(0, 2)"
                :key="doc.name"
                :href="toHref(doc.route_info)"
                class="text-[11px] font-medium text-blue-700 hover:text-blue-800"
                :data-helpdesk-incident-follow-up-doc="doc.name"
              >
                {{ doc.title || doc.name }}
              </a>
            </div>
          </div>

</div>

<div
  class="rounded border border-outline-gray-2 px-2.5 py-2"
  data-helpdesk-incident-reliability
>
  <div class="flex flex-wrap items-center gap-2">
    <span class="text-[11px] font-medium uppercase tracking-wider text-ink-gray-4">
      Reliability Context
    </span>
    <span
      class="rounded px-1.5 py-0.5 text-[11px]"
      :class="incidentReliabilityClass"
    >
      {{ incidentReliabilityStatusLabel }}
    </span>
  </div>
  <div class="mt-1 text-sm text-ink-gray-7">
    {{ incidentReliabilitySummary }}
  </div>
  <div v-if="incidentReliabilityMeta.length" class="mt-2 flex flex-wrap gap-2">
    <span
      v-for="item in incidentReliabilityMeta"
      :key="item"
      class="rounded bg-surface-gray-2 px-1.5 py-0.5 text-[11px] text-ink-gray-5"
    >
      {{ item }}
    </span>
  </div>
  <div v-if="incidentHistory.length" class="mt-2 space-y-1.5">
    <div
      v-for="item in incidentHistory"
      :key="item.name"
      class="rounded border border-outline-gray-2 bg-surface-gray-1 px-2.5 py-2"
      :data-helpdesk-incident-history-item="item.name"
    >
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <a
            :href="toHref(item.route_info)"
            class="text-sm font-medium text-ink-gray-8 hover:text-blue-600 transition-colors"
          >
            {{ item.title || item.name }}
          </a>
          <div class="mt-0.5 text-[11px] text-ink-gray-5">
            {{ incidentHistoryMeta(item) }}
          </div>
        </div>
        <span
          class="rounded px-1.5 py-0.5 text-[10px] font-medium"
          :class="incidentHistoryOutcomeClass(item.outcome)"
        >
          {{ item.outcome || 'Active' }}
        </span>
      </div>
      <div v-if="toHref(item.release_candidate?.route_info) !== '#' || toHref(item.postmortem?.route_info) !== '#'" class="mt-1.5 flex flex-wrap gap-2">
        <a
          v-if="toHref(item.release_candidate?.route_info) !== '#'"
          :href="toHref(item.release_candidate?.route_info)"
          class="text-[11px] font-medium text-blue-700 hover:text-blue-800"
        >
          Linked release
        </a>
        <a
          v-if="toHref(item.postmortem?.route_info) !== '#'"
          :href="toHref(item.postmortem?.route_info)"
          class="text-[11px] font-medium text-blue-700 hover:text-blue-800"
        >
          Follow-up doc
        </a>
      </div>
    </div>
  </div>
  <div v-else class="mt-2 text-[11px] text-ink-gray-5">
    No prior incidents recorded for this service area yet.
  </div>
</div>

<div
  v-if="incidentCounts.length"
          class="mt-3 flex flex-wrap gap-2 text-[11px] text-ink-gray-5"
        >
          <span
            v-for="item in incidentCounts"
            :key="item.label"
            class="rounded bg-surface-gray-2 px-1.5 py-0.5"
          >
            {{ item.value }} {{ item.label }}
          </span>
        </div>

        <div class="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            data-helpdesk-incident-resolve
            class="inline-flex items-center rounded-md border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-medium text-green-700 transition hover:bg-green-100 disabled:cursor-not-allowed disabled:opacity-60"
            :disabled="incidentActionLoading"
            @click="handleResolveIncident"
          >
            {{ incidentActionLoading ? "Saving..." : "Resolve incident" }}
          </button>
          <a
            v-if="incidentEpicHref !== '#'"
            :href="incidentEpicHref"
            class="inline-flex items-center rounded-md border border-outline-gray-2 px-3 py-1.5 text-xs font-medium text-ink-gray-7 transition hover:bg-surface-gray-2"
          >
            Open coordination epic
          </a>
          <a
            v-if="incidentReleaseHref !== '#'"
            :href="incidentReleaseHref"
            class="inline-flex items-center rounded-md border border-outline-gray-2 px-3 py-1.5 text-xs font-medium text-ink-gray-7 transition hover:bg-surface-gray-2"
          >
            Open release
          </a>
          <a
            v-if="incidentCommunicationHref !== '#'"
            :href="incidentCommunicationHref"
            class="inline-flex items-center rounded-md border border-outline-gray-2 px-3 py-1.5 text-xs font-medium text-ink-gray-7 transition hover:bg-surface-gray-2"
          >
            Open customer update
          </a>
        </div>
      </template>

      <template v-else>
        <div class="mt-3 text-sm text-ink-gray-6">
          Declare an incident when this ticket needs coordinated recovery, rollback, or customer communication.
        </div>
        <div class="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-helpdesk-incident-declare
            class="inline-flex items-center rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
            :disabled="incidentActionLoading"
            @click="handleDeclareIncident"
          >
            {{ incidentActionLoading ? "Declaring..." : "Declare incident" }}
          </button>
          <span class="text-xs text-ink-gray-4">
            This creates or reuses linked Gameplan coordination work for the incident.
          </span>
        </div>
      </template>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="text-sm text-ink-gray-4">
      Loading customer context...
    </div>

    <!-- No customer identified -->
    <div
      v-else-if="!customerData"
      class="text-sm text-ink-gray-4"
    >
      No customer context available for this ticket
    </div>

    <template v-else>
      <!-- Organization header -->
      <div v-if="customerData.organization" class="mb-4">
        <div class="text-xs font-medium text-ink-gray-5 uppercase tracking-wider mb-1">
          Customer
        </div>
        <a
          v-if="customerData.organization.route_info?.app_route"
          :href="customerData.organization.route_info.app_route"
          class="text-base font-semibold text-ink-gray-9 hover:text-blue-600 transition-colors"
        >
          {{ customerData.organization.organization_name }}
        </a>
        <div v-else class="text-base font-semibold text-ink-gray-9">
          {{ customerData.organization.organization_name }}
        </div>
        <div v-if="customerData.organization.industry" class="text-xs text-ink-gray-4 mt-0.5">
          {{ customerData.organization.industry }}
        </div>
      </div>

      <!-- Health badge -->
      <div v-if="customerData.health" class="mb-4">
        <div
          class="inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium"
          :class="healthClass"
        >
          <span class="w-1.5 h-1.5 rounded-full" :class="healthDotClass" />
          {{ customerData.health.summary }}
          <span class="text-ink-gray-5 font-normal">· Score {{ customerData.health.score }}</span>
        </div>
        <div v-if="customerData.health.risk_factors.length" class="mt-1.5 space-y-0.5">
          <div
            v-for="(rf, i) in customerData.health.risk_factors"
            :key="i"
            class="text-[11px] text-red-600"
          >
            ⚠ {{ rf }}
          </div>
        </div>
      </div>

      <!-- Counts summary -->
      <div v-if="customerData.counts" class="mb-4 flex flex-wrap gap-2">
        <span
          v-for="(count, label) in visibleCounts"
          :key="label"
          class="text-[11px] px-1.5 py-0.5 rounded bg-surface-gray-2 text-ink-gray-5"
        >
          {{ count }} {{ label }}
        </span>
      </div>

      <!-- Release Follow-up -->
      <div v-if="releaseFollowUpItems.length" class="mb-4" data-helpdesk-release-follow-up>
        <h3 class="text-xs font-medium text-ink-gray-5 uppercase tracking-wider mb-2">
          Release Follow-up
        </h3>
        <div class="space-y-1.5">
          <div
            v-for="item in releaseFollowUpItems"
            :key="item.name"
            class="rounded border border-outline-gray-2 px-2.5 py-2"
            :data-helpdesk-release-item="item.name"
          >
            <div class="flex items-start justify-between gap-3">
              <div>
                <a
                  :href="toHref(item.primary_route_info || item.route_info)"
                  class="text-sm font-medium text-ink-gray-8 hover:text-blue-600 transition-colors"
                >
                  {{ item.title }}
                </a>
                <div class="mt-0.5 text-[11px] text-ink-gray-5">
                  {{ item.adoption_summary?.customer_follow_up_label || 'Release follow-up' }}
                </div>
              </div>
              <span
                class="text-[10px] px-1 rounded"
                :class="item.adoption_summary?.is_complete ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'"
              >
                {{ item.adoption_summary?.status_label || 'Pending' }}
              </span>
            </div>
            <div
              class="mt-1.5 text-[11px] text-ink-gray-5"
              :data-helpdesk-release-summary="item.name"
            >
              {{ item.adoption_summary?.is_complete ? 'All tracked follow-up is complete.' : `Next: ${item.adoption_summary?.next_action_label || 'Continue follow-up'}` }}
            </div>
            <div class="mt-2 flex flex-wrap gap-2">
              <a
                v-if="toHref(item.wiki_route_info) !== '#'"
                :href="toHref(item.wiki_route_info)"
                class="text-[11px] font-medium text-blue-700 hover:text-blue-800"
              >
                Release notes
              </a>
              <a
                v-if="toHref(item.sprint_route_info) !== '#'"
                :href="toHref(item.sprint_route_info)"
                class="text-[11px] font-medium text-blue-700 hover:text-blue-800"
              >
                Sprint context
              </a>
              <a
                v-if="toHref(item.route_info) !== '#'"
                :href="toHref(item.route_info)"
                class="text-[11px] font-medium text-ink-gray-7 hover:text-ink-gray-8"
              >
                Release package
              </a>
            </div>
          </div>
        </div>
      </div>

      <!-- Open Tickets -->
      <SectionList
        v-if="openTickets.length"
        title="Open Tickets"
        :items="openTickets"
      />

      <!-- Active Tasks -->
      <SectionList
        v-if="activeTasks.length"
        title="Active Tasks"
        :items="activeTasks"
      />

      <!-- Deals -->
      <SectionList
        v-if="customerData.deals?.length"
        title="Deals"
        :items="dealItems"
      />

      <!-- Epics -->
      <SectionList
        v-if="customerData.epics?.length"
        title="Delivery Epics"
        :items="epicItems"
      />

      <!-- Recent Activity -->
      <div v-if="customerData.activity?.length" class="mb-4">
        <h3 class="text-xs font-medium text-ink-gray-5 uppercase tracking-wider mb-2">
          Recent Activity
        </h3>
        <div class="space-y-1.5">
          <div
            v-for="evt in customerData.activity.slice(0, 8)"
            :key="evt.log_name"
            class="flex gap-2 items-start"
          >
            <div class="mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0 bg-blue-400" />
            <div class="min-w-0 flex-1">
              <div class="text-sm text-ink-gray-7 leading-snug">{{ evt.label }}</div>
              <div class="text-[11px] text-ink-gray-4 mt-0.5">
                {{ evt.target_doctype }} {{ evt.target_name }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { routeInfoToHref } from "@/composables/useOpsMaturity";
import { TicketContactSymbol, TicketSymbol } from "@/types";
import { createResource, toast } from "frappe-ui";
import { computed, inject, watch, ref } from "vue";

// --- Inline SectionList component ---
const SectionList = {
  props: {
    title: String,
    items: Array,
  },
  template: `
    <div class="mb-4">
      <h3 class="text-xs font-medium text-ink-gray-5 uppercase tracking-wider mb-2">
        {{ title }}
      </h3>
      <div class="space-y-1.5">
        <a
          v-for="item in items"
          :key="item.key"
          :href="item.href || '#'"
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
            <span
              v-if="item.priority"
              class="text-[10px] px-1 rounded"
              :class="item.priority === 'Urgent' || item.priority === 'High' ? 'bg-red-50 text-red-600' : 'bg-surface-gray-2 text-ink-gray-5'"
            >
              {{ item.priority }}
            </span>
          </div>
          <div class="text-sm text-ink-gray-8 truncate">{{ item.title }}</div>
        </a>
      </div>
    </div>
  `,
};

const ticket = inject(TicketSymbol);
const ticketContact = inject(TicketContactSymbol);

const loading = ref(false);
const customerData = ref(null as any);
const incidentLoading = ref(false);
const incidentActionLoading = ref(false);

const FRIENDLY: Record<string, string> = {
  "GP Task": "Task",
  "HD Ticket": "Ticket",
  "CRM Deal": "Deal",
  "OM Epic": "Epic",
  "Wiki Page": "Doc",
  "CRM Organization": "Organization",
};

function friendly(dt: string) {
  return FRIENDLY[dt] || dt;
}

function toHref(routeInfo: any) {
  return routeInfoToHref(routeInfo) || "#";
}

function toItem(r: any) {
  return {
    key: `${r.doctype}::${r.name}`,
    title: r.title || r.subject || r.name,
    typeLabel: friendly(r.doctype),
    status: r.status || null,
    priority: r.priority || null,
    href: toHref(r.route_info),
  };
}

function formatDateTime(value: any) {
  if (!value) return null;
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function prettifyStatus(value: string | null | undefined) {
  if (!value) return "Not started";
  return String(value).replace(/_/g, " ");
}

function severityClass(value: string | null | undefined) {
  if (value === "Critical") return "bg-red-100 text-red-700";
  if (value === "High") return "bg-orange-100 text-orange-700";
  if (value === "Medium") return "bg-yellow-100 text-yellow-700";
  return "bg-surface-gray-2 text-ink-gray-6";
}


function phaseClass(value: string | null | undefined) {
  if (value === "Resolved") return "bg-green-100 text-green-700";
  if (value === "Monitoring") return "bg-blue-100 text-blue-700";
  if (value === "Mitigating" || value === "Declared") return "bg-red-100 text-red-700";
  return "bg-surface-gray-2 text-ink-gray-6";
}

function reliabilityClass(value: string | null | undefined) {
  if (value === "repeat") return "bg-red-100 text-red-700";
  if (value === "history") return "bg-yellow-100 text-yellow-700";
  return "bg-green-100 text-green-700";
}

function incidentHistoryOutcomeClass(value: string | null | undefined) {
  if (value === "Recovered") return "bg-green-100 text-green-700";
  if (value === "Action Required") return "bg-red-100 text-red-700";
  if (value === "Rollback Ready") return "bg-yellow-100 text-yellow-700";
  return "bg-surface-gray-2 text-ink-gray-6";
}

function incidentHistoryMeta(item: any) {
  return [
    item?.phase || null,
    item?.severity || null,
    item?.duration_hours != null ? `${item.duration_hours}h recovery` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

const incidentSummary = computed(() => ticket.value?.getIncidentSummary?.data || null);
const incidentStatus = computed(() => incidentSummary.value?.status || null);
const incidentOperations = computed(() => incidentSummary.value?.operations || null);
const incidentDeclared = computed(() => Boolean(incidentStatus.value?.is_declared));
const incidentPhaseLabel = computed(() => incidentStatus.value?.phase || null);
const incidentSeverityLabel = computed(() => incidentStatus.value?.severity || null);
const incidentCommander = computed(
  () => incidentStatus.value?.commander || incidentSummary.value?.epic?.incident_commander || null
);
const incidentDeclaredAtLabel = computed(
  () => formatDateTime(incidentStatus.value?.declared_at || incidentSummary.value?.epic?.incident_declared_at)
);
const incidentHeadline = computed(() => {
  if (incidentDeclared.value) {
    return incidentSummary.value?.epic?.title || "Incident coordination is active";
  }
  return "No active incident";
});
const incidentSubheadline = computed(() => {
  if (incidentDeclared.value) {
    return `Linked records: ${incidentSummary.value?.counts?.tickets || 0} tickets, ${incidentSummary.value?.counts?.tasks || 0} tasks, ${incidentSummary.value?.counts?.activity || 0} updates`;
  }
  return "Use this when the ticket needs coordinated engineering recovery or customer communication.";
});
const incidentPhaseClass = computed(() => phaseClass(incidentPhaseLabel.value));
const incidentSeverityClass = computed(() => severityClass(incidentSeverityLabel.value));
const incidentCounts = computed(() => {
  const counts = incidentSummary.value?.counts || {};
  return [
    { label: "tickets", value: counts.tickets || 0 },
    { label: "tasks", value: counts.tasks || 0 },
    { label: "docs", value: counts.docs || 0 },
    { label: "updates", value: counts.activity || 0 },
  ].filter((item) => item.value > 0);
});
const incidentRecoverySummary = computed(
  () => incidentOperations.value?.recovery?.summary || "No recovery workflow is linked yet."
);
const incidentRecoveryStatusLabel = computed(() =>
  prettifyStatus(incidentOperations.value?.recovery?.status)
);
const incidentRollbackSummary = computed(
  () => incidentOperations.value?.rollback?.summary || "No rollback guidance is documented yet."
);
const incidentRollbackStatusLabel = computed(() =>
  prettifyStatus(incidentOperations.value?.rollback?.status)
);
const incidentCommunicationSummary = computed(() => {
  const communication = incidentOperations.value?.communication;
  if (communication?.release_communication?.communication_summary) {
    return communication.release_communication.communication_summary;
  }
  return communication?.last_update_label || "No customer communication has been staged yet.";
});
const incidentCommunicationStatusLabel = computed(() =>
  prettifyStatus(incidentOperations.value?.communication?.status)
);
const incidentFollowUp = computed(() => incidentSummary.value?.postmortem || null);
const incidentFollowUpDocs = computed(() =>
  Array.isArray(incidentFollowUp.value?.postmortem_docs)
    ? incidentFollowUp.value.postmortem_docs
    : []
);
const incidentFollowUpStatusLabel = computed(() =>
  incidentFollowUp.value?.has_postmortem ? "Linked" : "Needed"
);

const incidentFollowUpSummary = computed(() => {
  if (incidentFollowUp.value?.has_postmortem) {
    return "Follow-up docs are linked and ready for review.";
  }
  return "Link a runbook or incident review doc so recovery decisions and follow-up work stay visible.";
});
const incidentHistory = computed(() =>
  Array.isArray(incidentSummary.value?.history?.items)
    ? incidentSummary.value.history.items
    : []
);
const incidentReliability = computed(() => incidentSummary.value?.reliability || null);
const incidentReliabilityStatusLabel = computed(() =>
  prettifyStatus(incidentReliability.value?.status || "stable")
);
const incidentReliabilityClass = computed(() =>
  reliabilityClass(incidentReliability.value?.status)
);
const incidentReliabilitySummary = computed(
  () =>
    incidentReliability.value?.summary ||
    "No prior incidents recorded for this service area yet."
);
const incidentReliabilityMeta = computed(() => {
  const reliability = incidentReliability.value || {};
  const items = [] as string[];
  if (reliability.history_count) {
    items.push(`${reliability.history_count} prior incidents`);
  }
  if (reliability.repeat_incident_count) {
    items.push(`${reliability.repeat_incident_count} in last 90 days`);
  }
  if (reliability.average_resolution_hours != null) {
    items.push(`Avg ${reliability.average_resolution_hours}h recovery`);
  }
  return items;
});
const incidentEpicHref = computed(() => toHref(incidentSummary.value?.epic?.route_info));
const incidentReleaseHref = computed(() =>
  toHref(incidentOperations.value?.release_candidate?.route_info)
);
const incidentCommunicationHref = computed(() =>
  toHref(incidentOperations.value?.communication?.release_communication?.route_info)
);

const openTickets = computed(() => {
  if (!customerData.value?.tickets) return [];
  return customerData.value.tickets
    .filter((t: any) => t.status !== "Resolved" && t.status !== "Closed")
    .map(toItem);
});

const activeTasks = computed(() => {
  if (!customerData.value?.tasks) return [];
  return customerData.value.tasks
    .filter((t: any) => t.status !== "Done" && t.status !== "Cancelled")
    .map(toItem);
});

const dealItems = computed(() => {
  if (!customerData.value?.deals) return [];
  return customerData.value.deals.map(toItem);
});

const epicItems = computed(() => {
  if (!customerData.value?.epics) return [];
  return customerData.value.epics.map(toItem);
});

const visibleCounts = computed(() => {
  const c = customerData.value?.counts;
  if (!c) return {};
  const out: Record<string, number> = {};
  if (c.tickets) out["tickets"] = c.tickets;
  if (c.tasks) out["tasks"] = c.tasks;
  if (c.epics) out["epics"] = c.epics;
  if (c.deals) out["deals"] = c.deals;
  if (c.docs) out["docs"] = c.docs;
  return out;
});

const releaseHistory = ref([] as any[]);

const releaseFollowUpItems = computed(() => {
  const items = Array.isArray(releaseHistory.value) ? releaseHistory.value : [];
  const currentTicket = String(ticket.value?.doc?.name || "");

  return [...items]
    .map((item: any) => ({
      ...item,
      matchesCurrentTicket: (item.matched_tickets || []).some(
        (ticketRow: any) => String(ticketRow.ticket || "") === currentTicket
      ),
    }))
    .sort((left: any, right: any) => Number(right.matchesCurrentTicket) - Number(left.matchesCurrentTicket))
    .slice(0, 3);
});

const healthClass = computed(() => {
  const s = customerData.value?.health?.summary;
  if (s === "At Risk") return "bg-red-50 text-red-700";
  if (s === "Needs Attention") return "bg-yellow-50 text-yellow-700";
  return "bg-green-50 text-green-700";
});

const healthDotClass = computed(() => {
  const s = customerData.value?.health?.summary;
  if (s === "At Risk") return "bg-red-500";
  if (s === "Needs Attention") return "bg-yellow-500";
  return "bg-green-500";
});

// Fetch customer data when ticket loads
const commandCenterResource = createResource({
  url: "ops_maturity.customer_command_center.get_customer_command_center",
  auto: false,
});
const customerTimelineResource = createResource({
  url: "ops_maturity.api.get_customer_change_timeline",
  auto: false,
});

// Try to find the CRM Organization for this ticket's contact
const orgLookupResource = createResource({
  url: "frappe.client.get_list",
  auto: false,
});
const contactEmailLookupResource = createResource({
  url: "frappe.client.get_list",
  auto: false,
});

async function refreshIncidentSummary() {
  if (!ticket.value?.getIncidentSummary || !ticket.value?.doc?.name) return;
  incidentLoading.value = true;
  try {
    await ticket.value.getIncidentSummary.submit();
  } catch (error) {
    console.debug("Incident summary lookup failed:", error);
  } finally {
    incidentLoading.value = false;
  }
}

async function handleDeclareIncident() {
  if (!ticket.value?.declareIncident) return;
  incidentActionLoading.value = true;
  try {
    await ticket.value.declareIncident.submit();
    ticket.value.reload();
    await refreshIncidentSummary();
    toast.success("Incident declared");
  } catch (error: any) {
    toast.error(error?.message || "Unable to declare incident");
  } finally {
    incidentActionLoading.value = false;
  }
}

async function handleResolveIncident() {
  if (!ticket.value?.resolveIncident) return;
  incidentActionLoading.value = true;
  try {
    await ticket.value.resolveIncident.submit();
    ticket.value.reload();
    await refreshIncidentSummary();
    toast.success("Incident resolved");
  } catch (error: any) {
    toast.error(error?.message || "Unable to resolve incident");
  } finally {
    incidentActionLoading.value = false;
  }
}

async function resolveOrganizationFromContact(contactName: string | null | undefined) {
  if (!contactName) return null;

  await orgLookupResource.fetch({
    doctype: "Dynamic Link",
    filters: {
      link_doctype: "CRM Organization",
      parenttype: "Contact",
      parent: contactName,
    },
    fields: ["link_name"],
    limit_page_length: 1,
  });

  return orgLookupResource.data?.[0]?.link_name || null;
}

function fallbackCustomerData(timelineResponse: any) {
  const customer = timelineResponse?.customer;
  if (!customer) return null;

  return {
    organization: customer.organization
      ? {
          name: customer.organization,
          organization_name: customer.organization_name || customer.organization,
          route_info: customer.organization_route_info || null,
        }
      : null,
    deals: [],
    epics: [],
    tasks: [],
    tickets: [],
    docs: [],
    activity: [],
    health: null,
    counts: {},
  };
}

watch(
  () => ticket.value?.doc?.name,
  async (ticketName) => {
    if (!ticketName) return;
    await refreshIncidentSummary();
  },
  { immediate: true }
);

watch(
  () => [
    ticket.value?.doc?.name,
    ticketContact.value?.data?.name,
    ticketContact.value?.data?.email_id,
    ticket.value?.doc?.raised_by,
  ],
  async ([ticketName, ticketContactName, ticketContactEmail, ticketRaisedBy]) => {
    customerData.value = null;
    releaseHistory.value = [];
    if (!ticketName) return;

    const contact = ticketContactName;
    const raisedBy = ticketContactEmail || ticketRaisedBy;

    loading.value = true;
    try {
      let orgName = null;
      let timelineResponse = null;

      if (contact) {
        try {
          await customerTimelineResource.fetch({
            contact,
            limit: 4,
          });
          timelineResponse = customerTimelineResource.data;
          releaseHistory.value = timelineResponse?.items || [];
          orgName = timelineResponse?.customer?.organization || null;
        } catch (timelineError) {
          console.debug("Release follow-up lookup failed:", timelineError);
        }
      }

      if (!orgName) {
        orgName = await resolveOrganizationFromContact(contact);
      }

      if (!orgName && raisedBy) {
        await contactEmailLookupResource.fetch({
          doctype: "Contact Email",
          filters: {
            email_id: raisedBy,
            parenttype: "Contact",
          },
          fields: ["parent"],
          limit_page_length: 1,
        });
        const fallbackContact = contactEmailLookupResource.data?.[0]?.parent;
        orgName = await resolveOrganizationFromContact(fallbackContact);
      }

      if (orgName) {
        try {
          await commandCenterResource.fetch({
            organization: orgName,
          });
          customerData.value = commandCenterResource.data;
        } catch (customerError) {
          console.debug("Customer context lookup failed:", customerError);
          customerData.value = fallbackCustomerData(timelineResponse);
        }

        if (!releaseHistory.value.length) {
          try {
            await customerTimelineResource.fetch({
              organization: orgName,
              limit: 4,
            });
            releaseHistory.value = customerTimelineResource.data?.items || [];
          } catch (timelineError) {
            console.debug("Release follow-up lookup failed:", timelineError);
          }
        }
      } else if (releaseHistory.value.length) {
        customerData.value = fallbackCustomerData(timelineResponse);
      }
    } catch (e) {
      // silently fail — customer context is optional
      console.debug("Customer context lookup failed:", e);
    } finally {
      loading.value = false;
    }
  },
  { immediate: true }
);
</script>
