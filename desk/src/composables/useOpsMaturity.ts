import { createResource } from "frappe-ui";
import { toValue, watch, type MaybeRefOrGetter } from "vue";

export interface OMRouteInfo {
  app?: string | null;
  doctype: string;
  name: string;
  surface: string;
  app_route?: string | null;
  desk_route?: string[] | null;
  web_route?: string | null;
}

export interface OMNavigationContext {
  route_info?: OMRouteInfo | null;
  gp_task?: string | null;
  epic?: string | null;
  gp_task_route_info?: OMRouteInfo | null;
  epic_route_info?: OMRouteInfo | null;
}

export interface OMNavigationLink {
  name: string;
  relation_type: string;
  source_doctype: string;
  source_name: string;
  target_doctype: string;
  target_name: string;
  counterparty_doctype?: string;
  counterparty_name?: string;
  counterparty_route_info?: OMRouteInfo | null;
}

export interface OMNavigationContract {
  route_info: OMRouteInfo | null;
  links: OMNavigationLink[];
  context?: OMNavigationContext | null;
}

export function routeInfoToHref(routeInfo?: OMRouteInfo | null) {
  if (!routeInfo) return "";
  if (routeInfo.app_route) return routeInfo.app_route;
  if (routeInfo.web_route) return routeInfo.web_route;

  const slug = routeInfo.doctype.toLowerCase().replace(/\s+/g, "-");
  return `/app/${slug}/${encodeURIComponent(routeInfo.name)}`;
}

export function useNavigationContract(
  doctype: string,
  name: MaybeRefOrGetter<string | null | undefined>
) {
  const navigation = createResource({
    url: "ops_maturity.api.get_navigation_contract",
    auto: false,
  });

  watch(
    () => toValue(name),
    (value) => {
      if (!value) return;
      navigation.submit({ doctype, name: String(value) });
    },
    { immediate: true }
  );

  return navigation;
}


// ── Work Context API (Milestone 11) ────────────────────────────

export interface WorkContextIdentity {
  doctype: string;
  name: string;
  title: string;
  status?: string | null;
  route_info?: OMRouteInfo | null;
  owner?: string;
  modified?: string;
  modified_by?: string;
}

export interface WorkContextDirectLink {
  field: string;
  label: string;
  doctype: string;
  name: string;
  title: string;
  status?: string | null;
  route_info?: OMRouteInfo | null;
}

export interface WorkContextRelated {
  doctype: string;
  name: string;
  title: string;
  status?: string | null;
  route_info?: OMRouteInfo | null;
  via_doctype?: string;
  via_name?: string;
  via_title?: string;
  relation_type?: string;
}

export interface WorkContextTimelineEvent {
  type: string;
  name?: string;
  id?: string;
  timestamp?: string;
  summary?: string;
  counterparty_doctype?: string;
  counterparty_name?: string;
  counterparty_title?: string;
  counterparty_route_info?: OMRouteInfo | null;
  event_type?: string;
  direction?: string;
  status?: string;
  error?: string | null;
  created_by?: string;
}

export interface WorkContextFull {
  identity: WorkContextIdentity;
  direct_links: WorkContextDirectLink[];
  graph_links: OMNavigationLink[];
  timeline: WorkContextTimelineEvent[];
  related: WorkContextRelated[];
  ops_context?: Record<string, unknown> | null;
}

export function useWorkContext(
  doctype: string,
  name: MaybeRefOrGetter<string | null | undefined>
) {
  const context = createResource({
    url: "ops_maturity.work_context.get_work_context",
    auto: false,
  });

  watch(
    () => toValue(name),
    (value) => {
      if (!value) return;
      context.submit({ doctype, name: String(value) });
    },
    { immediate: true }
  );

  return context;
}

export function friendlyDoctype(doctype?: string | null) {
  const map: Record<string, string> = {
    "GP Task": "Task",
    "HD Ticket": "Ticket",
    "CRM Deal": "Deal",
    "CRM Organization": "Organization",
    "OM Epic": "Epic",
    "OM Sprint": "Sprint",
    "OM Repository": "Repository",
    "Wiki Document": "Document",
    "Wiki Page": "Page",
    "Raven Channel": "Channel",
  };
  return map[doctype || ""] || doctype || "Record";
}
