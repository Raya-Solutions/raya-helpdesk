<template>
  <div>
    <LayoutHeader>
      <template #left-header>
        <div class="flex flex-col truncate">
          <Breadcrumbs :items="breadcrumbs" class="breadcrumbs">
            <template #prefix="{ item }">
              <Icon
                v-if="item.icon"
                :icon="item.icon"
                class="mr-1 h-4 flex items-center justify-center self-center"
              />
            </template>
          </Breadcrumbs>
          <TicketSLA />
        </div>
      </template>
      <template #right-header>
        <div class="flex gap-2 items-center">
          <Button
            data-helpdesk-ticket-action="incident"
            :label="incidentActionLabel"
            :variant="incidentDeclared ? 'subtle' : 'solid'"
            theme="red"
            :loading="ticket.declareIncident?.loading"
            @click="handleIncidentAction"
          >
            <template #prefix>
              <FeatherIcon :name="incidentActionIcon" class="h-4 w-4" />
            </template>
          </Button>
          <Button
            data-helpdesk-ticket-action="gp-task"
            :label="gpTaskActionLabel"
            variant="solid"
            theme="gray"
            :loading="ticket.ensureEscalatedGpTask?.loading"
            @click="handleGpTaskAction"
          >
            <template #prefix>
              <FeatherIcon :name="gpTaskButtonIcon" class="h-4 w-4" />
            </template>
          </Button>
          <MultipleAvatar
            :avatars="JSON.stringify(viewers)"
            size="md"
            :hide-name="true"
          />
          <TicketNavigation v-if="!embedded" :key="ticket.name" />
          <div v-if="normalActions.length" class="flex gap-2">
            <Button v-for="action in normalActions" v-bind="action">
              <template v-if="action.icon" #prefix>
                <FeatherIcon :name="action.icon" class="h-4 w-4" />
              </template>
            </Button>
          </div>
          <div v-if="groupedWithLabelActions.length">
            <div v-for="g in groupedWithLabelActions" :key="g.label">
              <Dropdown v-slot="{ open }" :options="g.action">
                <Button :label="g.label">
                  <template #suffix>
                    <FeatherIcon
                      :name="open ? 'chevron-up' : 'chevron-down'"
                      class="h-4"
                    />
                  </template>
                </Button>
              </Dropdown>
            </div>
          </div>
          <Dropdown :options="statusDropdown" placement="right">
            <template #default="{ open }">
              <Button :label="ticket.doc.status" ref="statusRef">
                <template #prefix>
                  <IndicatorIcon
                    :class="
                      ticketStatusStore.getStatus(ticket.doc.status)?.parsed_color
                    "
                  />
                </template>
              </Button>
            </template>
          </Dropdown>
          <Dropdown
            v-if="groupedActions.length"
            :options="groupedActions"
            placement="right"
          >
            <Button icon="more-horizontal" />
          </Dropdown>
          <Button v-if="embedded" variant="ghost" @click="openFullPage">
            {{ __("Open full ticket") }}
          </Button>
          <Button v-if="embedded" variant="ghost" @click="emit('close')">
            {{ __("Close panel") }}
          </Button>
        </div>
      </template>
    </LayoutHeader>
    <div
      v-if="linkedRecordPills.length || embedded"
      class="border-b border-gray-200 bg-white/80 px-4 py-3"
    >
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div v-if="linkedRecordPills.length" class="flex flex-wrap gap-2">
          <template v-for="pill in linkedRecordPills" :key="pill.label">
            <a
              v-if="pill.href"
              data-linked-pill
              :href="pill.href"
              class="inline-flex items-center rounded-full border bg-white px-3 py-1 text-xs font-medium text-gray-700 transition hover:bg-gray-100"
            >
              {{ pill.label }}
            </a>
            <span
              v-else
              data-linked-pill
              class="inline-flex items-center rounded-full border bg-white px-3 py-1 text-xs font-medium text-gray-700"
            >
              {{ pill.label }}
            </span>
          </template>
        </div>
        <div class="flex flex-wrap items-center gap-3 text-xs text-gray-600">
          <span>{{ gpTaskShortcutHint }}</span>
          <span>{{ incidentShortcutHint }}</span>
          <span v-if="embedded">{{ __("Esc closes the split panel") }}</span>
        </div>
      </div>
    </div>
  </div>
  <TicketMergeModal
    :ticket="ticket.doc"
    v-if="showMergeModal"
    v-model="showMergeModal"
    @update="ticket.reload()"
  />
  <TicketSubjectModal v-if="showSubjectDialog" v-model="showSubjectDialog" />
</template>

<script setup lang="ts">
import { MultipleAvatar } from "@/components";
import LayoutHeader from "@/components/LayoutHeader.vue";
import {
  routeInfoToHref,
  useNavigationContract,
} from "@/composables/useOpsMaturity";
import TicketMergeModal from "@/components/ticket/TicketMergeModal.vue";
import { setupCustomizations } from "@/composables/formCustomisation";
import { useNotifyTicketUpdate } from "@/composables/realtime";
import { useShortcut } from "@/composables/shortcuts";
import { useView } from "@/composables/useView";
import { globalStore } from "@/stores/globalStore";
import { useTicketStatusStore } from "@/stores/ticketStatus";
import {
  ActivitiesSymbol,
  CustomizationSymbol,
  TicketSymbol,
  View,
} from "@/types";
import { HDTicketStatus } from "@/types/doctypes";
import { getIcon } from "@/utils";
import { Breadcrumbs, call, Dropdown, toast } from "frappe-ui";
import { __ } from "@/translation";
import {
  computed,
  ComputedRef,
  h,
  inject,
  onBeforeUnmount,
  onMounted,
  PropType,
  ref,
  useTemplateRef,
  watch,
  watchEffect,
} from "vue";
import { useRoute, useRouter } from "vue-router";
import LucideMerge from "~icons/lucide/merge";
import { IndicatorIcon } from "../icons";
import TicketNavigation from "./TicketNavigation.vue";
import TicketSLA from "./TicketSLA.vue";
import TicketSubjectModal from "./TicketSubjectModal.vue";

const props = defineProps({
  viewers: {
    type: Array as PropType<string[]>,
    required: true,
  },
  embedded: {
    type: Boolean,
    default: false,
  },
});
const emit = defineEmits<{
  close: [];
}>();
const embedded = computed(() => props.embedded);

const route = useRoute();
const router = useRouter();
const { findView } = useView("HD Ticket");
const ticketStatusStore = useTicketStatusStore();

const ticket = inject(TicketSymbol);
const customizations = inject(CustomizationSymbol);
const activities = inject(ActivitiesSymbol);
const navigation = useNavigationContract(
  "HD Ticket",
  computed(() => ticket.value?.doc?.name)
);

const showSubjectDialog = ref(false);

const { notifyTicketUpdate } = useNotifyTicketUpdate(ticket.value?.name);
const statusDropdown = computed(() => {
  const statuses =
    ticketStatusStore.statuses.data?.filter((s) => s.enabled) || [];
  return statuses.map((o: HDTicketStatus) => ({
    label: o.label_agent,
    value: o.label_agent,
    onClick: () => {
      notifyTicketUpdate("Status", o.label_agent);
      if (ticket.value.doc.status === o.label_agent) return;
      ticket.value.setValue.submit(
        { status: o.label_agent },
        {
          onSuccess() {
            activities.value.reload();
          },
        }
      );
    },
    icon: () =>
      h(IndicatorIcon, {
        class: o.parsed_color,
      }),
  }));
});
const breadcrumbs = computed(() => {
  let items = [{ label: __("Tickets"), route: { name: "TicketsAgent" } }];
  if (route.query.view) {
    const currView: ComputedRef<View> = findView(route.query.view as string);
    if (currView) {
      items.push({
        label: currView.value?.label,
        icon: getIcon(currView.value?.icon),
        route: { name: "TicketsAgent", query: { view: currView.value?.name } },
      });
    }
  }
  items.push({
    label: ticket.value.doc?.subject,
    onClick: () => {
      showSubjectDialog.value = true;
    },
  });
  return items;
});

function updateField(fieldname: string, value: string, callback = () => {}) {
  const doc = ticket.value;
  doc.setValue.submit({
    [fieldname]: value,
  });
  callback();
}

const showMergeModal = ref(false);
const showMergeOption = computed(() => {
  return (
    !ticket.value.doc.is_merged &&
    ["Open", "Paused"].includes(ticket.value.doc.status_category)
  );
});
const defaultActions = computed(() => {
  let items = [];

  if (showMergeOption.value) {
    items.push({
      label: __("Merge Ticket"),
      icon: LucideMerge,
      condition: () => !ticket.value.doc.is_merged,
      onClick: () => (showMergeModal.value = true),
    });
  }
  return [
    {
      group: __("Default actions"),
      hideLabel: true,
      items,
    },
  ];
});
const actions = ref([]);
const normalActions = computed(() => {
  const hiddenLabels = [
    __("View GP Task"),
    __("Create GP Task"),
    __("Open GP Task"),
    __("View Gameplan Task"),
    __("Create Gameplan Task"),
    __("Open Gameplan Task"),
  ];

  return actions.value.filter(
    (action) => !action.group && !hiddenLabels.includes(action.label)
  );
});

const groupedWithLabelActions = computed(() => {
  let _actions = [];

  actions.value
    .filter((action) => action.buttonLabel && action.group)
    .forEach((action) => {
      let groupIndex = _actions.findIndex(
        (a) => a.label === action.buttonLabel
      );
      if (groupIndex > -1) {
        _actions[groupIndex].action.push(action);
      } else {
        _actions.push({
          label: action.buttonLabel,
          action: [action],
        });
      }
    });
  return _actions;
});

const groupedActions = computed(() => {
  let _actions = [];
  _actions = _actions.concat(
    actions.value.filter((action) => action.group && !action.buttonLabel)
  );
  return _actions;
});

const gpTaskActionLabel = computed(() =>
  navigation.data?.context?.gp_task
    ? __("Open Gameplan task")
    : __("Create Gameplan task")
);

const gpTaskButtonIcon = computed(() =>
  navigation.data?.context?.gp_task ? "external-link" : "plus"
);

const gpTaskShortcutHint = computed(() =>
  navigation.data?.context?.gp_task
    ? __("Shift+G opens the linked Gameplan task")
    : __("Shift+G creates a linked Gameplan task")
);

const incidentSummary = computed(() => ticket.value?.getIncidentSummary?.data || null);
const incidentStatus = computed(() => incidentSummary.value?.status || null);
const incidentDeclared = computed(() => Boolean(incidentStatus.value?.is_declared));
const incidentActionLabel = computed(() => {
  if (!incidentDeclared.value) {
    return __("Declare incident");
  }

  const severity = incidentStatus.value?.severity;
  const phase = incidentStatus.value?.phase;
  if (severity && phase) {
    return __("Incident: {0} · {1}", [severity, phase]);
  }
  if (phase) {
    return __("Incident: {0}", [phase]);
  }
  return __("Open incident command");
});
const incidentActionIcon = computed(() =>
  incidentDeclared.value ? "radio" : "alert-triangle"
);
const incidentShortcutHint = computed(() =>
  incidentDeclared.value
    ? __("Shift+I opens incident command")
    : __("Shift+I declares an incident")
);

const linkedRecordPills = computed(() => {
  const pills: Array<{ label: string; href?: string }> = [];
  const context = navigation.data?.context;

  if (context?.gp_task) {
    pills.push({
      label: `Gameplan task ${context.gp_task}`,
      href: routeInfoToHref(context.gp_task_route_info),
    });
  }

  if (context?.epic) {
    pills.push({
      label: `Epic ${context.epic}`,
      href: routeInfoToHref(context.epic_route_info),
    });
  }

  return pills;
});

const customizationCtx = computed(() => ({
  doc: ticket?.value?.doc,
  call,
  router,
  toast,
  $dialog: globalStore().$dialog,
  updateField,
  createToast: toast.create,
}));

watchEffect(async () => {
  if (customizations.value?.data) {
    await setupCustomizations(
      customizations.value.data,
      customizationCtx.value
    );

    actions.value = [
      ...defaultActions.value,
      ...(customizations.value?.data?._customActions || []),
    ];
  }
});

watch(
  () => [
    ticket.value?.doc?.name,
    ticket.value?.doc?.om_escalated_gp_task,
    ticket.value?.doc?.om_epic,
  ],
  ([value]) => {
    if (!value) return;
    navigation.submit({
      doctype: "HD Ticket",
      name: String(value),
    });
    if (!ticket.value?.getIncidentSummary) return;
    ticket.value.getIncidentSummary.submit().catch(() => null);
  },
  { immediate: true }
);

function normalizeQuery(next: Record<string, string | undefined>) {
  const query = {
    ...route.query,
    ...next,
  } as Record<string, string | undefined>;

  Object.keys(query).forEach((key) => {
    if (!query[key]) {
      delete query[key];
    }
  });

  return query;
}

function openRoute(href?: string) {
  if (!href) return;
  window.location.assign(href);
}

function openIncidentPanel() {
  const baseQuery = normalizeQuery({
    view: typeof route.query.view === "string" ? route.query.view : undefined,
    opsTab: "customer",
  });

  if (route.name === "TicketAgent") {
    router.push({
      name: "TicketAgent",
      params: { ticketId: ticket.value.doc.name },
      query: baseQuery,
    });
    return;
  }

  router.push({
    name: "TicketsAgent",
    query: normalizeQuery({
      ...baseQuery,
      ticket: ticket.value.doc.name,
    }),
  });
}

function openFullPage() {
  router.push({
    name: "TicketAgent",
    params: { ticketId: ticket.value.doc.name },
    query: normalizeQuery({
      view: route.query.view ? String(route.query.view) : undefined,
      opsTab: route.query.opsTab ? String(route.query.opsTab) : undefined,
    }),
  });
}

async function handleGpTaskAction() {
  const taskRoute = navigation.data?.context?.gp_task_route_info;
  if (taskRoute) {
    openRoute(routeInfoToHref(taskRoute));
    return;
  }

  const response = await ticket.value.ensureEscalatedGpTask.submit();
  ticket.value.reload();
  navigation.submit({
    doctype: "HD Ticket",
    name: ticket.value.doc.name,
  });
  toast.success(
    response?.created
      ? __("Linked Gameplan task created")
      : __("Linked Gameplan task is ready")
  );
}

async function handleIncidentAction() {
  if (incidentDeclared.value) {
    openIncidentPanel();
    return;
  }

  try {
    await ticket.value.declareIncident.submit();
    ticket.value.reload();
    await navigation.submit({
      doctype: "HD Ticket",
      name: ticket.value.doc.name,
    });
    await ticket.value.getIncidentSummary.submit();
    toast.success(__("Incident declared and linked work is ready"));
    openIncidentPanel();
  } catch (error) {
    toast.error(error?.message || __("Unable to declare incident"));
  }
}

function shortcutsBlocked(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest(
      'input, textarea, select, [contenteditable="true"], [contenteditable=""], [role="textbox"], [role="dialog"], [role="menu"]'
    )
  );
}

function handleKeydown(event: KeyboardEvent) {
  if (shortcutsBlocked(event.target)) return;

  if (event.shiftKey && event.key.toLowerCase() === "g") {
    event.preventDefault();
    handleGpTaskAction();
    return;
  }

  if (event.shiftKey && event.key.toLowerCase() === "i") {
    event.preventDefault();
    handleIncidentAction();
    return;
  }

  if (props.embedded && event.key === "Escape") {
    event.preventDefault();
    emit("close");
  }
}

const statusRef = useTemplateRef("statusRef");

onMounted(() => {
  useShortcut("s", () => {
    statusRef.value?.$el?.nextElementSibling?.click();
  });
  document.addEventListener("keydown", handleKeydown);
});

onBeforeUnmount(() => {
  document.removeEventListener("keydown", handleKeydown);
});
</script>

<style>
.breadcrumbs button {
  background-color: inherit !important;
  &:hover,
  &:focus {
    background-color: inherit !important;
  }
}
</style>
