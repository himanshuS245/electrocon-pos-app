# Reminder / Notification Module — Complete Technical Summary

> **Purpose of this document:** Serve as a single source of truth for the entire Reminder/Notification module. Every component, form field, validation rule, API call, state shape, UI flow, and edge case is documented here. Use this as the reference for any future development or extension of the module.

---

## Table of Contents

1. [Module Overview](#1-module-overview)
2. [File Inventory](#2-file-inventory)
3. [Data Model & Reminder Object Shape](#3-data-model--reminder-object-shape)
4. [Redux State Architecture (ReminderSlice)](#4-redux-state-architecture-reminderslice)
5. [API Layer (ReminderService)](#5-api-layer-reminderservice)
6. [Component-by-Component Breakdown](#6-component-by-component-breakdown)
   - 6.1 [Reminder.jsx — Inline Embedded Component](#61-reminderjsx--inline-embedded-component)
   - 6.2 [AddReminderSidebar.jsx — Standalone Sidebar Entry Point](#62-addremindersidebarjsx--standalone-sidebar-entry-point)
   - 6.3 [AddCommonReminderForm.jsx — Cross-Module Reminder Form](#63-addcommonreminderformjsx--cross-module-reminder-form)
   - 6.4 [NotificationSidebar.jsx — Global Notification Bell Panel](#64-notificationsidebarjsx--global-notification-bell-panel)
   - 6.5 [CompleteRemiderSidebar.jsx — Mark as Complete Flow](#65-completeremidersidebarjsx--mark-as-complete-flow)
   - 6.6 [RescheduleReminderSidebar.jsx — Reschedule Flow](#66-rescheduleremindersidebarjsx--reschedule-flow)
   - 6.7 [TimePicker Component](#67-timepicker-component)
7. [Module Constants & Enumerations](#7-module-constants--enumerations)
8. [Complete UI Flow Diagrams](#8-complete-ui-flow-diagrams)
9. [Form Field Reference — All Forms](#9-form-field-reference--all-forms)
10. [Validation Rules — All Forms](#10-validation-rules--all-forms)
11. [API Calls — Complete Reference](#11-api-calls--complete-reference)
12. [Reminder Status Lifecycle](#12-reminder-status-lifecycle)
13. [Sorting & Filtering Logic](#13-sorting--filtering-logic)
14. [Pagination & Infinite Scroll](#14-pagination--infinite-scroll)
15. [Cross-Component Interactions & Side Effects](#15-cross-component-interactions--side-effects)
16. [Toast Notifications Reference](#16-toast-notifications-reference)
17. [Key Implementation Details & Gotchas](#17-key-implementation-details--gotchas)
18. [Language / i18n Keys Used](#18-language--i18n-keys-used)

---

## 1. Module Overview

The Reminder/Notification module allows users to:

- **Create** reminders linked to specific business records (Purchase Orders, Sales Orders, Sales Enquiries, Customers, Vendors) or as standalone (OTHER type).
- **View** reminders in a timeline list, either embedded within a record detail page or in a global notification panel.
- **Edit** existing pending/rescheduled reminders.
- **Delete** reminders that have not been completed.
- **Reschedule** a reminder — which creates a new reminder with `parent_id` pointing to the original, and marks the original as `rescheduled`.
- **Mark as Complete** — marks a reminder as read/completed with a mandatory note explaining the outcome.
- **Filter** reminders by module type, specific record, and status (in the standalone AddCommonReminderForm list tab).

The module integrates with the Redux `NotificationList` and `NotificationFilterList` thunks (from `ThemeSlice`) for the global notification bell, and uses its own `ReminderSlice` for per-reference-record reminder lists.

---

## 2. File Inventory

| File | Role |
|------|------|
| `Reminder.jsx` | Embedded inline reminder component. Used inside record detail pages (PO, SO, etc.). Contains add/edit/reschedule form + timeline list side-by-side. |
| `AddReminderSidebar.jsx` | Thin wrapper sidebar. Entry point for the standalone "Set Reminder" sidebar accessed from the global nav or a generic button. Renders `AddCommonReminderForm` inside a `CommonSidebar`. |
| `AddCommonReminderForm.jsx` | Full-featured standalone reminder form. Supports module + record selection. Has two tabs: "Set Reminders" (form) and "List" (filterable notification list). Used inside `AddReminderSidebar`. |
| `NotificationSidebar.jsx` | Global notification bell panel. Shows all pending, unread notifications for the current user. Supports infinite scroll. Has Complete and Reschedule action buttons per item. |
| `CompleteRemiderSidebar.jsx` | Sidebar form to mark a reminder as complete. Single field: `note` (required). Calls `NotificationSeen` thunk. |
| `RescheduleReminderSidebar.jsx` | Sidebar form to reschedule a reminder. Pre-populates from the original reminder. Creates a new reminder with `parent_id`. |
| `ReminderService.jsx` | Pure API service layer. Four functions: create, getByReference, delete, update. |
| `ReminderSlice.jsx` | Redux slice. Manages `reminders` (list by reference) and `reminderMutation` (loading state for CUD operations). |
| `Reminder.scss` | Styles for the embedded Reminder component and sidebar notification items. |
| `AddCommonReminderForm.scss` | Styles specific to the standalone form. |

---

## 3. Data Model & Reminder Object Shape

A reminder/notification object returned from the API has the following shape (inferred from all component usages):

```js
{
  notification_id: number,          // Primary key. Used everywhere as the unique identifier.
  title: string,                     // Short title of the reminder (max 120 chars).
  message: string,                   // Body/description of the reminder (max 200 chars).
  note: string | null,               // Completion or reschedule note. Shown when is_read === 1.
  remind_at: string,                 // ISO datetime string. The scheduled reminder time.
  status: "pending" | "rescheduled" | "completed",  // Current lifecycle status.
  is_read: 0 | 1,                    // 0 = unread/pending action, 1 = completed/read.
  module: string,                    // Type code: "PO" | "SO" | "ENQ" | "CUSTOMER" | "VENDOR" | "OTHER"
  reference_id: number | null,       // FK to the linked business record.
  reference_number: string | null,   // Display number of the linked record (e.g., PO-0001).
  parent_id: number | null,          // FK to the original reminder if this is a reschedule.
  created_by_name: string,           // Display name of the user who created the reminder.
  assigned_users: [                  // Array of users assigned to this reminder.
    {
      user_id: number,
      user_name: string
    }
  ]
}
```

**Key field behaviours:**
- `notification_id` is aliased as `id` or `reminder_id` in some places — all three are checked: `reminder?.notification_id ?? reminder?.id ?? reminder?.reminder_id`.
- `remind_at` is also sometimes stored as `schedule_at` or `schedule_date` in older data — the display utility falls back: `item?.remind_at || item?.schedule_at || item?.schedule_date`.
- `is_read === 1` means the reminder has been actioned (completed). The `note` field is shown only when `is_read === 1`.
- `status === "completed"` hides all action buttons (Edit, Delete, Reschedule, Complete).

---

## 4. Redux State Architecture (ReminderSlice)

### State Shape

```js
{
  reminder: {
    reminders: {
      isLoading: boolean,         // True while getRemindersByReference is pending.
      data: ReminderObject[],     // List of reminders for the currently viewed reference record.
      totalRecords: number        // Total count (for potential pagination).
    },
    reminderMutation: {
      isLoading: boolean          // True during any create/update/delete operation.
    }
  }
}
```

### Exported Selectors

| Selector | Returns |
|----------|---------|
| `reminder_list` | `state.reminder.reminders.data` — array of reminder objects |
| `reminder_list_loading` | `state.reminder.reminders.isLoading` |
| `reminder_mutation_loading` | `state.reminder.reminderMutation.isLoading` |

### Async Thunks

| Thunk | Action Type | Description |
|-------|-------------|-------------|
| `getRemindersByReference` | `reminder/list-by-reference` | Fetches all reminders for a given `reference_type` + `reference_id`. |
| `createReminder` | `reminder/create` | Creates a new reminder. Used for both new reminders and reschedules. |
| `deleteReminder` | `reminder/delete` | Hard-deletes a reminder by `notification_id`. |
| `updateReminder` | `reminder/update` | Updates an existing reminder by `notification_id`. |

### `normalizeReminderPayload` utility

The slice uses this internal function to handle inconsistent API response shapes. It handles three cases:
1. Response is a plain array → `{ data: payload, totalRecords: payload.length }`
2. Response has `{ data: [...] }` → uses `payload.data`
3. Response has `{ data: { data: [...] } }` → uses `payload.data.data`
4. Anything else → `{ data: [], totalRecords: 0 }`

### `resetReminderState` action

Exported from slice. Resets `reminders` to initial empty state. Used when navigating away from a record detail page.

---

## 5. API Layer (ReminderService)

All functions call a shared `API` axios instance. Base path: `/notifications`.

| Function | Method | Endpoint | Parameters | Description |
|----------|--------|----------|------------|-------------|
| `createReminderAPI` | POST | `/notifications/create/0` | `data` (payload object) | Creates a new reminder. The `0` in the URL means "no existing ID" (new record). |
| `getRemindersByReferenceAPI` | GET | `/notifications/reminders?reference_type={type}&reference_id={id}` | `reference_type`, `reference_id` | Fetches all reminders linked to a specific business record. |
| `deleteReminderAPI` | DELETE | `/notifications/delete/{notification_id}` | `notification_id` | Deletes a reminder permanently. |
| `updateReminderAPI` | POST | `/notifications/create/{notification_id}` | `notification_id`, `payload` | Updates an existing reminder. Uses the same `/create` endpoint but with the notification_id in the URL. |

**Important:** Both create and update use the POST `/notifications/create/:id` endpoint. New = ID `0`, update = actual `notification_id`.

### Create/Update Payload Shape

```js
{
  title: string,                        // Required. Trimmed string.
  message: string,                      // Required. Trimmed string.
  remind_at: "YYYY-MM-DD HH:mm:ss",    // Required. Formatted by moment.js.
  type: string,                          // Module type code: "PO" | "SO" | "ENQ" | "CUSTOMER" | "VENDOR" | "OTHER"
  reference_id: number | undefined,     // Omitted entirely for "OTHER" type.
  parent_id: number | null,             // null for new, set to original notification_id when rescheduling.
  note: string,                          // Empty string for new reminders, required for reschedule.
  assigned_users: number[]              // Array of user_id values. Empty array if none assigned.
}
```

---

## 6. Component-by-Component Breakdown

---

### 6.1 `Reminder.jsx` — Inline Embedded Component

**Usage context:** Embedded directly inside record detail pages (e.g., Purchase Order detail, Sales Order detail). Renders as a two-column panel: form on the left, timeline list on the right.

**Props:**

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `referenceId` | number/string | Yes | — | The ID of the parent business record. All reminders are linked to this. Form is disabled if null. |
| `type` | string | No | `"PO"` | The module type code. Gets normalized to uppercase. |
| `heading` | string | No | `"Reminders"` | Title shown above the form column. |
| `listHeading` | string | No | `"Reminder Timeline"` | Title shown above the list column. |
| `autoFetch` | boolean | No | `true` | If true, auto-fetches reminders when `referenceId` and `type` are both present. |
| `onChange` | function | No | — | Callback fired after create/update/delete. Receives `(action: "created"|"updated"|"deleted", payload)`. |
| `className` | string | No | `""` | Extra CSS class on the wrapper div. |

**Internal State:**

| State | Type | Purpose |
|-------|------|---------|
| `sortedReminders` | array | Derived from Redux `reminder_list`, sorted by status priority then date. |
| `editingId` | number\|null | When set, the form is in Edit mode for this notification_id. |
| `reminderScheduleID` | number\|null | When set, the form is in Reschedule mode for this notification_id. |
| `hasTimeError` | boolean | Tracks whether the TimePicker has a validation error. Blocks form submission. |
| `showCompletionSidebar` | boolean | Controls `CompleteRemiderSidebar` visibility. |
| `selectedReminderForCompletion` | object\|null | The reminder object passed to `CompleteRemiderSidebar`. |
| `assignedUsersID` | number[] | Array of selected user IDs for the MultiSelect. |
| `paginationField` | object | Used for fetching client users list (for the assign-to MultiSelect). |

**Form Fields (Reminder.jsx inline form):**

| Field | Type | Required | Visible When | Constraints |
|-------|------|----------|--------------|-------------|
| Title | InputText | Yes | Always | maxLength: 120 |
| Message | InputTextarea | Yes | Always | maxLength: 200, rows: 4, autoResize: false |
| Note | InputTextarea | Conditional | **Only when `reminderScheduleID` is set** (Reschedule mode) | maxLength: 200, rows: 4 |
| Reminder Date | Calendar (PrimeReact) | Yes | Always | minDate: today, dateFormat: Utils.DEFAULT_DATE_FORMAT_CALENDARDDMMYY, showIcon |
| Reminder Time | TimePicker (custom) | Yes | Always | enforceMinTime: true, disabled if no date selected |
| Assign To | MultiSelect | No | Always | Loads from `clientUsers` Redux state via `getClientUsers`. optionLabel: user_name, optionValue: user_id, maxSelectedLabels: 4, searchable with 400ms debounce |

**Validation Schema (dynamic — `getReminderSchema(isRescheduling)`):**
- `title`: required, trimmed
- `message`: required, trimmed
- `remind_at`: required, must be a valid date
- `note`: required + trimmed **only** when `reminderScheduleID !== null` (rescheduling mode), otherwise optional

**Button states (bottom of form):**

| State | Button(s) Shown | Condition |
|-------|-----------------|-----------|
| Normal (Add mode) | "Add" button (pi-plus icon) | `editingId === null && reminderScheduleID === null` |
| Edit mode | "Update" button + "Cancel" button | `editingId !== null` |
| Reschedule mode | "Reschedule" button (pi-clock icon) + "Cancel" button | `reminderScheduleID !== null` |

All action buttons are disabled when: `!referenceId || mutationLoading || formik.isSubmitting || !resolvedType`

**Timeline List Column:**
- Shows `sortedReminders` (sorted by status priority: pending → rescheduled → completed, then by `remind_at` ascending).
- Each item shows: title, date, creator name, message, note (if read), assigned users.
- Action buttons per item (shown only when `is_read == 0 || status != "completed"`):
  - **Delete** — calls `handleDelete` → `dispatch(deleteReminder(id))`
  - **Edit** — calls `handleEditReminder` → populates form, sets `editingId`
  - **Reschedule** — calls `handleReminderSchedule` → populates form, sets `reminderScheduleID`
  - **Mark as Complete** — opens `CompleteRemiderSidebar`
- Refresh button in list header. Calls `fetchReminders()`.
- Loading spinner shown when `listLoading` is true.
- Empty state shown when `sortedReminders.length === 0`.

**Auto-fetch logic:**
- `canFetch = Boolean(autoFetch && referenceId && resolvedType)`
- `fetchReminders()` is called when `canFetch` becomes true (via useEffect).
- `fetchReminders()` also resets form, clears `editingId`, `reminderScheduleID`, and `assignedUsersID`.

**After successful operations:**
- Create/Update/Delete all call `fetchReminders()` to reload the list.
- Create/Update/Delete all dispatch `NotificationList(defaultNotificationPagination)` to refresh the global notification bell count.
- `onChange` callback is fired if provided.

---

### 6.2 `AddReminderSidebar.jsx` — Standalone Sidebar Entry Point

**Usage context:** Opened from a global "Set Reminder" button, typically in a top nav or quick-action area. Not linked to a specific record at open time — the user selects the module and record inside.

**Props:**

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `visible` | boolean | Yes | Controls sidebar visibility. |
| `handleCancel` | function | Yes | Called on close/cancel. |

**Internal State:**

| State | Purpose |
|-------|---------|
| `formRef` | Ref passed to `AddCommonReminderForm` so the sidebar's Submit button can trigger the form's submit. |
| `showCompletionSidebar` | Passed as prop to `AddCommonReminderForm` to control CompleteRemider sub-sidebar. |
| `selectedReminder` | Passed to `AddCommonReminderForm` for the currently selected reminder in the list. |
| `showRescheduleSidebar` | Passed to `AddCommonReminderForm` to control Reschedule sub-sidebar. |

**Key behaviour:**
- Uses `useImperativeHandle` inside `AddCommonReminderForm` — the form exposes a `submit()` method via `ref`. The sidebar's "Submit" button calls `formRef.current.submit()`.
- `isTop` prop of `CommonSidebar` is set to `visible && !showCompletionSidebar && !showRescheduleSidebar` — this ensures the sidebar doesn't stay on top when a sub-sidebar is open.
- On successful form submission, calls `handleCancel()` to close the sidebar.

---

### 6.3 `AddCommonReminderForm.jsx` — Cross-Module Reminder Form

**Usage context:** Rendered inside `AddReminderSidebar`. The most feature-rich reminder creation interface. Supports any module type and allows browsing all existing reminders with filters.

**This component uses `forwardRef` and exposes `{ submit: () => formik.handleSubmit() }` via `useImperativeHandle`.**

**Two Tabs (TabMenu):**
1. **Tab 0 — "Set Reminders"** (`pi-bell`): The reminder creation/edit form.
2. **Tab 1 — "List"** (`pi-list`): Filterable, paginated list of all notifications.

#### Tab 0 — Form Fields

| Field | Type | Required | Visible When | Constraints |
|-------|------|----------|--------------|-------------|
| Module | Dropdown | Yes | Always | Options: PO, SO, ENQ, CUSTOMER, VENDOR, OTHER |
| Record (dynamic label) | Dropdown | Conditional | Module is selected AND module ≠ "OTHER" | Dynamically loaded based on module. Searchable with 500ms debounce. |
| Title | InputText | Yes | Always | maxLength: 120 |
| Message | InputTextarea | Yes | Always | maxLength: 200, rows: 4, autoResize: false |
| Reminder Date | Calendar | Yes | Always | minDate: today, dateFormat from Utils |
| Reminder Time | TimePicker | Yes | Always | enforceMinTime: true, disabled if no date |
| Assign To | MultiSelect | No | Always | Client users list. optionLabel: user_name, optionValue: user_id, max 4 labels shown |

**Record field by module:**

| Module | Dropdown options source | Filter fields | Display template |
|--------|------------------------|---------------|-----------------|
| PO | `getPurchaseOrderSlice` → `get_purchase_order` selector | `po_number,document_number` | Shows `po_number || document_number` |
| SO | `GetAllSaleOrder` → `so_data` selector | `so_number,document_number` | Shows `so_number || document_number` |
| ENQ | `GetInquiry` → `all_inquiry` selector | `inquiry_no` | Shows `inquiry_no` |
| CUSTOMER | `GetCustomerList` → `customers` selector | `customer_name,phone_no` | Shows `customer_name` + `phone_no` on separate lines |
| VENDOR | `getAllVendorsPagination` → `vendors_list_pagi` selector | `vendor_name` | Shows `vendor_name` |
| OTHER | No record dropdown | — | N/A |

**getReferenceId logic:**
```js
PO      → record.id || record.po_id
SO      → record.id || record.so_id
ENQ     → record.id || record.inquiry_id
CUSTOMER→ record.id || record.customer_id
VENDOR  → record.id || record.vendor_id
```

**Validation Schema:**
- `module`: required
- `title`: required, trimmed
- `message`: required, trimmed
- `remind_at`: required, must be a date, **must be in the future** (custom `.test('is-future', ...)` using `moment(value).isAfter(moment())`)

**Edit Mode (when editing from list tab):**
- `editMode = true`, `editingNotificationId` is set.
- `selectedModule` is set from `notification.module`.
- `tempReferenceId` is set from `notification.reference_id`.
- After `recordsList` loads, a `useEffect` searches for the matching record and sets `formik.values.record`.
- On successful update: resets form, switches to Tab 1 (List).

**Payload construction:**
```js
{
  title: values.title.trim(),
  message: values.message.trim(),
  remind_at: moment(values.remind_at).format("YYYY-MM-DD HH:mm:ss"),
  type: values.module,
  ...(values.module !== 'OTHER' && reference_id && { reference_id }),
  parent_id: null,
  note: '',
  assigned_users: assignedUsersID.length > 0 ? assignedUsersID : []
}
```
Note: `reference_id` is only included in payload if module is not "OTHER" and a reference_id was resolved.

#### Tab 1 — List View with Filters

**Filter fields:**

| Field | Type | Options/Source |
|-------|------|---------------|
| Status | Dropdown | "Pending", "Rescheduled", "Completed" (showClear) |
| Module | Dropdown | All MODULE_OPTIONS (showClear). Changing this resets `filterRecord`. |
| Record (dynamic) | Dropdown | Same as form tab; loads based on `filterData.filterModule`. Hidden when module is null or "OTHER". |

**Filtering behaviour:**
- Uses `NotificationFilterList` thunk (from ThemeSlice) instead of the `ReminderSlice` thunks.
- Dispatch is triggered whenever `activeTab === 1` AND any of `filterModule`, `filterRecord`, `filterStatus`, or `pageIndex` changes.
- Filter params sent: `{ ...paginationField, module, reference_id, status }`.
- Changing any filter resets `pageIndex` to 1.

**List rendering:**
- Each item rendered as `NotificationItem` (memoized sub-component).
- `NotificationItem` shows: title, message, assigned users, date, reference_number, note (if is_read === 1), creator name.
- Actions shown when `status !== "completed"`: Delete, Edit, Reschedule, Complete.
- Reschedule/Complete open the parent's `showRescheduleSidebar`/`showCompletionSidebar` via props callbacks.
- `CompleteRemiderSidebar` and `RescheduleReminderSidebar` are rendered at the bottom of this component, controlled by props passed from `AddReminderSidebar`.

**Infinite scroll:**
- Container ref: `timelineRef`. onScroll handler fires when `scrollTop + clientHeight >= scrollHeight`.
- On trigger: increments `paginationField.pageIndex` if `notifications.length < totalRecords && currentPage < totalPages`.
- Uses `all_notification_*` selectors from ThemeSlice (separate from notification bell's `notification_*` selectors).

**resetForm function:**
- Resets all form values, `assignedUsersID`, `selectedModule`, `recordsList`, `editMode`, `editingNotificationId`, `tempReferenceId`, all `filterData`.
- Dispatches both `NotificationFilterList` and `NotificationList` to refresh global data.

---

### 6.4 `NotificationSidebar.jsx` — Global Notification Bell Panel

**Usage context:** Opened from the notification bell icon in the main layout header. Shows unread/pending reminders assigned to or created for the current user.

**Props:**

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `dispatch` | function | Yes | Redux dispatch (passed in from parent). |
| `visible` | boolean | Yes | Controls sidebar visibility. |
| `onHide` | function | Yes | Called to close sidebar. |
| `setPaginationField` | function | Yes | Allows updating the pagination state in the parent. |
| `paginationField` | object | Yes | Current pagination state for notification list. |

**Data source:**
- Uses ThemeSlice selectors: `notification_data`, `notification_TotalPage`, `notification_CurrentPage`, `notification_data_records`, `notification_data_loading`.
- **NOT** from `ReminderSlice` — this is the global notification feed.

**Filter applied to displayed notifications:**
```js
.filter((item) => item?.is_read === 0 && item?.status == "pending")
```
Only shows unread (`is_read === 0`) AND pending status items.

**Local merge logic (for pagination):**
- On `pageIndex === 1`: replaces all local notifications with fresh data.
- On `pageIndex > 1`: merges by `notification_id` — existing items updated with backend data, new items appended.

**Per-item display:**
- Title, message, assigned_users, remind_at (formatted), reference_number, creator name.
- Note is shown only when `is_read === 1` (edge case: might never show here since filtered to is_read === 0).

**Per-item actions:**
- If `is_read === 1` (already read): Only **Reschedule** button shown.
- If `is_read === 0` (unread): Both **Reschedule** and **Mark as Complete** buttons shown.

**Infinite scroll:**
- Ref: `timelineRef`. Scroll container style: `height: 90vh, overflowY: scroll`.
- Trigger: `scrollTop + clientHeight >= scrollHeight - 10` (10px buffer).
- On trigger: increments `paginationField.pageIndex` via `setPaginationField`.
- Guard: does not trigger if `isLoading` or if all records already loaded.

**Sub-sidebars:**
- `CompleteRemiderSidebar`: `reference_id={null}` (global context, no specific record refresh needed).
- `RescheduleReminderSidebar`: Uses the same `paginationField` for post-action refresh.

**Also dispatches `getClientUsers(paginationField)`** on mount and paginationField change (for user data needed by sub-sidebars).

---

### 6.5 `CompleteRemiderSidebar.jsx` — Mark as Complete Flow

**Usage context:** Opened from either `Reminder.jsx` timeline list, `NotificationSidebar.jsx`, or `AddCommonReminderForm.jsx` list. Asks user for a completion note.

**Props:**

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `visible` | boolean | Yes | Controls visibility. |
| `onHide` | function | Yes | Called to close sidebar. |
| `dispatch` | function | Yes | Redux dispatch. |
| `selectedReminderForCompletion` | object | Yes | The reminder being completed. Needs `notification_id` and `module`. |
| `paginationField` | object | Yes | Used to refresh `NotificationList` after completion. |
| `reference_id` | number\|null | Yes | If non-null, also refreshes `getRemindersByReference` for this record. |

**Form Fields:**

| Field | Type | Required | Constraints |
|-------|------|----------|-------------|
| Note | InputTextarea | **Yes** | Must be non-empty after trim. rows: 5, cols: 30, autoResize: false, full width |

**Validation schema (`completeSchema`):**
```js
note: Yup.string().trim().required(" is required")
```

**Submission flow:**
1. Validates `selectedReminderForCompletion?.notification_id` exists. Shows warning toast if not.
2. Dispatches `NotificationSeen({ id: notificationId, note: values.note.trim() })` (from ThemeSlice).
3. On success:
   - Success toast.
   - Dispatches `NotificationList(paginationField)` to refresh bell.
   - If `reference_id` is provided (not null/undefined/empty): also dispatches `getRemindersByReference({ reference_type: selectedReminderForCompletion.module, reference_id })`.
   - Resets form.
   - Calls `onHide()`.
4. On failure: Error toast with `res?.payload` message.

**Note on `reference_id` usage:**
- In `Reminder.jsx`: `reference_id={referenceId}` — passes the record's ID, so the timeline refreshes.
- In `NotificationSidebar.jsx`: `reference_id={null}` — no record-specific refresh.
- In `AddCommonReminderForm.jsx`: `reference_id={null}` — no record-specific refresh.

---

### 6.6 `RescheduleReminderSidebar.jsx` — Reschedule Flow

**Usage context:** Opened from `NotificationSidebar.jsx` or `AddCommonReminderForm.jsx`. Creates a new reminder linked to the original via `parent_id`.

**Props:**

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `visible` | boolean | Yes | Controls visibility. |
| `onHide` | function | Yes | Called to close sidebar. |
| `dispatch` | function | Yes | Redux dispatch. |
| `paginationField` | object | Yes | Used to refresh `NotificationList` after rescheduling. |
| `reminder` | object | Yes | The original reminder being rescheduled. |

**Pre-population:** Uses `useMemo` on `reminder?.notification_id` to derive `initialValues`. Pre-fills title, message, note, remind_at from the original reminder.

**Form Fields:**

| Field | Type | Required | Constraints |
|-------|------|----------|-------------|
| Title | InputText | Yes | maxLength: 120 |
| Message | InputTextarea | Yes | maxLength: 200, rows: 4, cols: 6, autoResize: false |
| Note | InputTextarea | **Yes** | maxLength: 200, rows: 4, cols: 6, autoResize: false |
| Reminder Date | Calendar | Yes | minDate: today, showIcon |
| Reminder Time | TimePicker | Yes | enforceMinTime: true, disabled if no date |
| Assign To | MultiSelect | No | Loaded from `users` Redux state |

**Validation schema (`reminderSchema`):**
```js
title: required + trim
message: required + trim
remind_at: required date
note: required + trim   // ← Note is REQUIRED in reschedule (unlike new creation)
```

**Key behaviour — `assignedUsersID` initialization:**
- `useEffect` on `[visible, reminder?.notification_id]`: when sidebar opens, pre-fills `assignedUsersID` from `reminder.assigned_users.map(u => u.user_id)`.

**Payload sent:**
```js
{
  title, message, remind_at,
  type: reminder?.module,
  note: values?.note?.trim() || '',
  parent_id: reminder?.notification_id,     // ← Links to original reminder
  reference_id: reminder?.reference_id,
  assigned_users: assignedUsersID.length > 0 ? assignedUsersID : []
}
```

**Post-success:**
- Success toast.
- `formik.resetForm()`, `setAssignedUsersID([])`.
- `dispatch(NotificationList(paginationField))`.
- `onHide()`.

**Note:** `RescheduleReminderSidebar` uses `createReminder` thunk (not `updateReminder`). The reschedule is a **new reminder creation** with `parent_id` set. The backend is responsible for marking the original as "rescheduled".

---

### 6.7 `TimePicker` Component

**Path:** `../../../components/TimePicker` (not in reminder folder, shared component)

**Props:**

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `value` | Date\|null | null | The current Date object (only time portion used for display; date portion preserved). |
| `onChange` | function | — | Receives a new Date object with updated hours/minutes. |
| `onBlur` | function | — | Standard blur handler. |
| `onError` | function | — | Called with `true`/`false` whenever error state changes. Consumers block submit when `true`. |
| `placeholder` | string | "HH:MM" | Placeholder text. |
| `disabled` | boolean | false | Disables all inputs. |
| `className` | string | "" | Extra class. |
| `enforceMinTime` | boolean | false | When true, validates time is ≥ 10 minutes from now. |

**Internal state:** `hours` (string), `minutes` (string), `period` ("AM"/"PM"), `hasError` (boolean), `errorMessage` (string).

**Two validation paths:**
1. `validateOnly(dateToValidate)` — called from `[value]` useEffect. Only updates error state, **never calls onChange** (prevents infinite loop).
2. `validateAndUpdate(hrs, mins, per)` — called from user input handlers. Validates AND calls `onChange` with new Date.

**Time validation rules (when `enforceMinTime = true`):**
- Time cannot be in the past (< now).
- Time must be at least 10 minutes from now.
- The `now` reference has seconds zeroed: `now.setSeconds(0, 0)`.
- Comparison uses `Date.getTime()` (full timestamp), NOT minutes-of-day math — this correctly handles times on future dates.

**12-hour to 24-hour conversion:**
```
PM + hour ≠ 12  → hour + 12
AM + hour === 12 → 0
Otherwise       → hour as-is
```

**Input components:** Two `InputNumber` fields (hours: 1–12, minutes: 0–59) + a `Dropdown` for AM/PM.
- Hours input: auto-focuses minutes when 2 digits entered.
- Right arrow key in hours: focuses minutes.
- Left arrow key in minutes (cursor at position 0): focuses hours.

---

## 7. Module Constants & Enumerations

### Module Types (used as `type` / `module` in API)

| Code | Label | Business Record |
|------|-------|----------------|
| `PO` | Purchase Order | Purchase Orders |
| `SO` | Sales Order | Sales Orders |
| `ENQ` | Sales Enquiry | Inquiries / Enquiries |
| `CUSTOMER` | Customer | Customer records |
| `VENDOR` | Vendor | Vendor records |
| `OTHER` | Other | No linked record (`reference_id` omitted from payload) |

### Reminder Statuses

| Status | Description | Action buttons visible |
|--------|-------------|----------------------|
| `pending` | Active, unactioned | Yes (Edit, Delete, Reschedule, Complete) |
| `rescheduled` | A new reminder was created from this one | Yes (Edit, Delete, Reschedule, Complete) in `Reminder.jsx`; No in notification-based views |
| `completed` | Marked as done with a note | No action buttons |

### Sort Priority (Reminder.jsx timeline sort)

```
pending     → 1 (shown first)
rescheduled → 2
completed   → 3 (shown last)
```

Within the same status, sorted by `remind_at` ascending (earliest first).

### `defaultNotificationPagination` (from constants/constantfile)

Used when dispatching `NotificationList` after CRUD operations. Shape inferred from usage:
```js
{
  pageIndex: 1,
  pageSize: [default],
  // ... other pagination fields
}
```

---

## 8. Complete UI Flow Diagrams

### Flow A: Creating a Reminder from a Record Detail Page (Reminder.jsx)

```
User opens record detail (e.g. PO detail page)
  └→ Reminder.jsx mounts with referenceId + type
       └→ autoFetch=true → fetchReminders() → getRemindersByReference API call
            └→ Timeline list populated

User fills: Title, Message, Reminder Date, Reminder Time, Assign To (optional)
  └→ Clicks "Add" button
       └→ formik validates
            └→ referenceId check (warn if missing)
            └→ hasTimeError check (block if true)
            └→ dispatch(createReminder(payload))
                 ├→ SUCCESS: toast, reset form, fetchReminders(), dispatch(NotificationList)
                 └→ FAILURE: error toast
```

### Flow B: Editing a Reminder (Reminder.jsx)

```
User clicks Edit icon on a reminder in timeline
  └→ handleEditReminder(reminder)
       └→ formik.setValues(reminder data)
       └→ setAssignedUsersID(assigned users)
       └→ setEditingId(notification_id)
            └→ Form title changes, button becomes "Update" + "Cancel"

User modifies fields → clicks "Update"
  └→ dispatch(updateReminder({ notification_id: editingId, payload }))
       ├→ SUCCESS: toast, setEditingId(null), resetForm, fetchReminders(), dispatch(NotificationList)
       └→ FAILURE: error toast

User clicks "Cancel"
  └→ handleCancelEdit() → setEditingId(null), resetForm, clearAssignedUsers
```

### Flow C: Rescheduling a Reminder (Reminder.jsx inline form)

```
User clicks Reschedule icon on a reminder
  └→ handleReminderSchedule(reminder)
       └→ setEditingId(null)  ← clears any edit mode
       └→ setReminderScheduleID(notification_id)
       └→ formik.setValues(reminder data)
       └→ setAssignedUsersID(assigned users)
            └→ Form now shows "Note" field (required)
            └→ Button becomes "Reschedule" + "Cancel"

User fills Note, adjusts date/time → clicks "Reschedule"
  └→ payload includes parent_id = reminderScheduleID
  └→ dispatch(createReminder(payload))   ← NEW reminder, not update
       ├→ SUCCESS: toast, resetForm, setReminderScheduleID(null), fetchReminders(), dispatch(NotificationList)
       └→ FAILURE: error toast
```

### Flow D: Rescheduling from NotificationSidebar

```
User clicks Reschedule icon on a notification item
  └→ handleReminderSchedule(notification)
       └→ setSelectedReminderForReschedule(notification)
       └→ setShowRescheduleSidebar(true)
            └→ RescheduleReminderSidebar opens, pre-populated

User edits, submits
  └→ dispatch(createReminder(payload with parent_id))
       ├→ SUCCESS: toast, resetForm, dispatch(NotificationList(paginationField)), onHide()
       └→ FAILURE: error toast
```

### Flow E: Marking as Complete

```
User clicks Complete icon (any context)
  └→ setSelectedReminderForCompletion(reminder)
  └→ setShowCompletionSidebar(true)
       └→ CompleteRemiderSidebar opens

User enters completion Note → clicks Submit
  └→ dispatch(NotificationSeen({ id, note }))
       ├→ SUCCESS:
       │    toast
       │    dispatch(NotificationList(paginationField))
       │    if reference_id → dispatch(getRemindersByReference(...))
       │    resetForm, onHide()
       └→ FAILURE: error toast
```

### Flow F: Adding via AddReminderSidebar (Standalone)

```
User clicks global "Set Reminder" button
  └→ AddReminderSidebar opens
       └→ AddCommonReminderForm renders with Tab 0 active

Tab 0 — Set Reminders:
  User selects Module (required)
    └→ if not "OTHER": Record dropdown appears, records loaded via dispatch
  User fills: Title, Message, Reminder Date, Reminder Time, Assign To (optional)
  Sidebar Submit button → formRef.current.submit() → formik.handleSubmit()
    └→ SUCCESS: toast, resetForm, props.onSuccess() → handleCancel() (closes sidebar)
    └→ FAILURE: error toast

Tab 1 — List:
  Optional filters: Status, Module, Record
    └→ Each filter change → dispatch(NotificationFilterList(...))
  Infinite scroll for more results
  Per-item actions: Edit (switches to Tab 0), Delete, Reschedule (opens sub-sidebar), Complete (opens sub-sidebar)
```

---

## 9. Form Field Reference — All Forms

### Summary Table

| Form | Field | Component | Required | Max Length | Notes |
|------|-------|-----------|----------|------------|-------|
| Reminder.jsx | Title | InputText | ✅ | 120 | |
| Reminder.jsx | Message | InputTextarea | ✅ | 200 | rows:4 |
| Reminder.jsx | Note | InputTextarea | ✅ only in reschedule mode | 200 | rows:4, shown only when `reminderScheduleID` is set |
| Reminder.jsx | Reminder Date | Calendar | ✅ | — | minDate:today |
| Reminder.jsx | Reminder Time | TimePicker | ✅ | — | enforceMinTime:true |
| Reminder.jsx | Assign To | MultiSelect | ❌ | — | user_id values |
| AddCommonReminderForm | Module | Dropdown | ✅ | — | PO/SO/ENQ/CUSTOMER/VENDOR/OTHER |
| AddCommonReminderForm | Record | Dropdown | ✅ (if module ≠ OTHER) | — | dynamic per module |
| AddCommonReminderForm | Title | InputText | ✅ | 120 | |
| AddCommonReminderForm | Message | InputTextarea | ✅ | 200 | rows:4 |
| AddCommonReminderForm | Reminder Date | Calendar | ✅ | — | minDate:today |
| AddCommonReminderForm | Reminder Time | TimePicker | ✅ | — | enforceMinTime:true |
| AddCommonReminderForm | Assign To | MultiSelect | ❌ | — | |
| RescheduleReminderSidebar | Title | InputText | ✅ | 120 | Pre-filled from original |
| RescheduleReminderSidebar | Message | InputTextarea | ✅ | 200 | rows:4, Pre-filled |
| RescheduleReminderSidebar | Note | InputTextarea | ✅ | 200 | rows:4, ALWAYS required here |
| RescheduleReminderSidebar | Reminder Date | Calendar | ✅ | — | |
| RescheduleReminderSidebar | Reminder Time | TimePicker | ✅ | — | enforceMinTime:true |
| RescheduleReminderSidebar | Assign To | MultiSelect | ❌ | — | Pre-filled from original |
| CompleteRemiderSidebar | Note | InputTextarea | ✅ | — | rows:5, full-width |

---

## 10. Validation Rules — All Forms

### Reminder.jsx (dynamic schema)

```js
title:     Yup.string().trim().required()
message:   Yup.string().trim().required()
remind_at: Yup.date().nullable().required()
note:      isRescheduling ? Yup.string().trim().required() : Yup.string()
```

Additional guard: `hasTimeError` state from TimePicker is checked before dispatching — blocks submission even if Yup passes.

Also: if `!referenceId`, shows a warning toast and returns early (does not call API).

### AddCommonReminderForm

```js
module:    Yup.string().required()
title:     Yup.string().trim().required()
message:   Yup.string().trim().required()
remind_at: Yup.date().nullable().required()
             .test('is-future', 'Reminder time must be in the future',
               value => value ? moment(value).isAfter(moment()) : false)
```

Additional guard: `hasTimeError` checked before dispatch. If `reference_id` cannot be resolved and module ≠ "OTHER", shows error toast and returns.

### RescheduleReminderSidebar

```js
title:     Yup.string().trim().required()
message:   Yup.string().trim().required()
remind_at: Yup.date().nullable().required()
note:      Yup.string().trim().required()   // Always required in reschedule
```

Additional guard: `hasTimeError` checked before dispatch.

### CompleteRemiderSidebar

```js
note: Yup.string().trim().required()
```

Additional guard: checks `selectedReminderForCompletion?.notification_id` exists.

---

## 11. API Calls — Complete Reference

| Component | Action | Thunk/Action | API endpoint | Method | Payload / Params |
|-----------|--------|-------------|--------------|--------|-----------------|
| Reminder.jsx | Mount/fetch | `getRemindersByReference` | GET `/notifications/reminders` | GET | `?reference_type=X&reference_id=Y` |
| Reminder.jsx | Create | `createReminder` | POST `/notifications/create/0` | POST | Full payload (see §5) |
| Reminder.jsx | Update | `updateReminder` | POST `/notifications/create/{id}` | POST | `{ notification_id, payload }` |
| Reminder.jsx | Delete | `deleteReminder` | DELETE `/notifications/delete/{id}` | DELETE | `notification_id` |
| Reminder.jsx | After CUD | `NotificationList` | ThemeSlice action | varies | `defaultNotificationPagination` |
| Reminder.jsx | Users | `getClientUsers` | UserSlice action | varies | `paginationField` |
| AddCommonReminderForm | Create | `createReminder` | POST `/notifications/create/0` | POST | Full payload |
| AddCommonReminderForm | Update | `updateReminder` | POST `/notifications/create/{id}` | POST | `{ notification_id, payload }` |
| AddCommonReminderForm | Delete | `deleteReminder` | DELETE `/notifications/delete/{id}` | DELETE | `notification_id` |
| AddCommonReminderForm | List | `NotificationFilterList` | ThemeSlice action | varies | pagination + filters |
| AddCommonReminderForm | After CUD | `NotificationList` | ThemeSlice action | varies | `defaultNotificationPagination` |
| AddCommonReminderForm | PO records | `getPurchaseOrderSlice` | PO slice action | varies | — |
| AddCommonReminderForm | SO records | `GetAllSaleOrder` | SO slice action | varies | — |
| AddCommonReminderForm | ENQ records | `GetInquiry` | Inquiry slice action | varies | — |
| AddCommonReminderForm | Customer records | `GetCustomerList` | Customer slice action | varies | paginationField |
| AddCommonReminderForm | Vendor records | `getAllVendorsPagination` | Vendor slice action | varies | paginationField |
| AddCommonReminderForm | Users | `getClientUsers` | UserSlice action | varies | paginationField |
| NotificationSidebar | List | `NotificationList` | ThemeSlice | varies | paginationField |
| NotificationSidebar | Users | `getClientUsers` | UserSlice | varies | paginationField |
| CompleteRemiderSidebar | Complete | `NotificationSeen` | ThemeSlice action | varies | `{ id, note }` |
| CompleteRemiderSidebar | Refresh global | `NotificationList` | ThemeSlice action | varies | paginationField |
| CompleteRemiderSidebar | Refresh record | `getRemindersByReference` | ReminderSlice | GET | `{ reference_type, reference_id }` |
| RescheduleReminderSidebar | Reschedule | `createReminder` | POST `/notifications/create/0` | POST | Full payload with parent_id |
| RescheduleReminderSidebar | Refresh global | `NotificationList` | ThemeSlice action | varies | paginationField |

---

## 12. Reminder Status Lifecycle

```
[CREATED]
    │
    ▼
[pending]  ──── Mark Complete ──→  [completed]  (is_read: 1)
    │
    └──── Reschedule ──→ original marked [rescheduled]
                         new reminder created [pending] with parent_id = original.notification_id
```

- **pending**: Active. All actions available (Edit, Delete, Reschedule, Complete).
- **rescheduled**: Original reminder after a reschedule was created. In `Reminder.jsx`, action buttons still shown (condition: `is_read == 0 || status != "completed"`). In `NotificationSidebar`, only shown if `is_read === 0 && status === "pending"` (effectively hidden since status is now rescheduled — but not filtered from `Reminder.jsx`).
- **completed**: Terminal state. No action buttons shown. Note is always displayed.

**is_read field:**
- `0` = not completed
- `1` = completed (note visible)

---

## 13. Sorting & Filtering Logic

### Reminder.jsx Timeline Sort

Performed client-side on the Redux `reminder_list` array every time it changes:

```js
statusPriority: { pending: 1, rescheduled: 2, completed: 3 }
sort: by statusPriority first, then by remind_at ascending (moment valueOf)
```

### AddCommonReminderForm List Filters

Server-side via `NotificationFilterList` thunk with parameters:
- `module`: module type code (empty string = all)
- `reference_id`: resolved from selected filter record (null = all)
- `status`: "pending" | "rescheduled" | "completed" (empty string = all)
- Plus standard pagination fields

### NotificationSidebar Filter

Client-side filter applied after data is received from `NotificationList`:
```js
.filter((item) => item?.is_read === 0 && item?.status == "pending")
```

---

## 14. Pagination & Infinite Scroll

### Reminder.jsx
- Does NOT paginate its reminder list. `getRemindersByReference` fetches all reminders for the reference record. No infinite scroll in timeline.

### NotificationSidebar
- `paginationField` managed by parent component. `setPaginationField` is passed as prop.
- On scroll to bottom (with 10px buffer): increments `pageIndex`.
- Merge strategy: page 1 = replace, page > 1 = smart merge by `notification_id`.
- Guards: does not load more if `isLoading` or `notifications.length >= totalRecords` or `currentPage >= totalPages`.

### AddCommonReminderForm (List tab)
- `paginationField` managed internally with `setState`.
- On scroll to bottom (no buffer): increments `pageIndex`.
- Merge strategy: identical to NotificationSidebar.
- Filter change resets `pageIndex` to 1.
- Uses `all_notification_*` selectors (separate Redux state path from the bell's `notification_*`).

### paginationField default shape (for client users / records)
```js
{
  pageSize: 25,         // (defaultRows in AddCommonReminderForm)
  pageIndex: 1,
  sortColumn: "",
  orderBy: "desc",
  searchValue: "",
  module: "",           // AddCommonReminderForm only
  reference_id: null,   // AddCommonReminderForm only
  status: ""            // AddCommonReminderForm only
}
```

---

## 15. Cross-Component Interactions & Side Effects

### Redux State Cross-Dependencies

1. **ThemeSlice ↔ All components**: `NotificationList` is dispatched by `Reminder.jsx`, `RescheduleReminderSidebar`, and `CompleteRemiderSidebar` after every mutation to keep the global notification bell count in sync.

2. **ReminderSlice ↔ Reminder.jsx**: The embedded component exclusively uses `ReminderSlice` for its list. Other components (AddCommonReminderForm, NotificationSidebar) use ThemeSlice selectors.

3. **UserSlice ↔ Multiple components**: `getClientUsers` is dispatched in `Reminder.jsx`, `NotificationSidebar.jsx`, and `AddCommonReminderForm.jsx` to populate the Assign To MultiSelect.

### `isTop` prop on CommonSidebar

When nested sidebars are open (Complete or Reschedule opening on top of Notification or AddReminder), the outer sidebar sets `isTop={false}` to prevent z-index conflicts:
- `AddReminderSidebar`: `isTop={visible && !showCompletionSidebar && !showRescheduleSidebar}`
- `CompleteRemiderSidebar` and `RescheduleReminderSidebar`: `isTop={visible}` (always on top when open)

### Record List Loading (AddCommonReminderForm)

All record lists (PO, SO, ENQ, Customer, Vendor) are loaded into their respective Redux slices and read back via selectors. CUSTOMER and VENDOR support search-based filtering via `handleRecordFilter` with 500ms debounce. PO, SO, ENQ do not support server-side search filtering — their entire list is loaded.

### Edit Mode Record Pre-selection (AddCommonReminderForm)

When editing a notification from the list tab:
1. `editMode = true`, `editingNotificationId = notification.notification_id`.
2. `selectedModule` is set from `notification.module`.
3. `tempReferenceId` is stored from `notification.reference_id`.
4. A `useEffect` on `[editMode, tempReferenceId, recordsList, selectedModule]` watches for the records to load, then finds and sets the matching record in `formik.values.record`.
5. Once matched, `tempReferenceId` is cleared.

---

## 16. Toast Notifications Reference

| Context | Severity | Summary | Detail |
|---------|----------|---------|--------|
| Create success | success | "Reminder Added" | API message or "Reminder created successfully." |
| Update success | success | "Reminder Updated" | API message or "Reminder updated successfully." |
| Delete success | success | "Reminder Deleted" | API message or "Reminder removed successfully." |
| Complete success | success | "Reminder Completed" | API message or "Reminder marked as complete with your note." |
| Reschedule success | success | "Reminder Rescheduled" | API message or "Reminder rescheduled successfully." |
| Create fail | error | "Error" | `res?.payload` or "Unable to create reminder." |
| Update fail | error | "Error" | `res?.payload` or "Unable to update reminder." |
| Delete fail | error | "Error" | `res?.payload` or "Unable to delete reminder." |
| Complete fail | error | "Error" | `res?.payload` or "Unable to complete reminder." |
| Reschedule fail | error | "Error" | `res?.payload` or "Unable to reschedule reminder." |
| Missing referenceId | warn | "Reference Missing" | "Save the document before creating reminders." |
| Missing notification_id in complete | warn | "Error" | "Reminder ID not found." |
| Missing record selection (AddCommon) | error | "Error" | "Please select a record" |
| AddCommonReminderForm delete success | success | "Deleted" | "Reminder deleted successfully" |
| AddCommonReminderForm update success | success | "Success" | "Reminder updated successfully" |
| AddCommonReminderForm create success | success | "Success" | "Reminder created successfully" |

---

## 17. Key Implementation Details & Gotchas

### 1. Note field conditionally required in Reminder.jsx
The Yup schema is re-generated on every render using `getReminderSchema(reminderScheduleID !== null)`. When `reminderScheduleID` is set, note becomes required. The Note field itself is also conditionally rendered (`{reminderScheduleID && <div>...`).

### 2. TimePicker's validateOnly vs validateAndUpdate
TimePicker has two internal validation functions to prevent infinite loops. `validateOnly` never calls `onChange` and is used only when the external `value` prop changes. `validateAndUpdate` calls `onChange` and is used only on direct user interaction. This design avoids the `onChange → parent updates value → useEffect fires → onChange → ...` loop.

### 3. Reschedule = new createReminder with parent_id
Reschedule does NOT call `updateReminder`. It calls `createReminder` with `parent_id` set to the original `notification_id`. The backend handles marking the original as "rescheduled". Frontend never directly sets status.

### 4. Two separate notification Redux paths
- `ReminderSlice` (`reminder.reminders`): used only by embedded `Reminder.jsx` for per-record reminder timelines.
- `ThemeSlice notification_*` selectors: used by `NotificationSidebar` for the global bell.
- `ThemeSlice all_notification_*` selectors: used by `AddCommonReminderForm` list tab for the cross-module list.
Do NOT mix these up when extending the module.

### 5. API create vs update endpoint
Both create and update use POST `/notifications/create/:id`. New reminder = `:id` is `0`. Update = `:id` is the `notification_id`. This is an unconventional API design but it's consistent throughout the codebase.

### 6. referenceId guard in Reminder.jsx
If `referenceId` is falsy (record not yet saved), the Add/Update/Reschedule buttons are disabled AND an early return in `onSubmit` fires a warning toast. The form is still accessible but non-submittable.

### 7. assigned_users are user_id arrays in payloads, user objects in responses
When sending: `assigned_users: [1, 2, 3]` (array of user_id integers).
When receiving: `assigned_users: [{ user_id: 1, user_name: "Alice" }, ...]`.

### 8. `normalizeTypeValue` in Reminder.jsx
The `type` prop is uppercased: `(value || "").toString().toUpperCase()`. The fallback is `"PO"` if no type is provided. Always pass an explicit `type` prop to avoid unintended defaults.

### 9. Notification sidebar only shows pending + unread
`NotificationSidebar` applies a client-side filter: `is_read === 0 && status === "pending"`. Items with status "rescheduled" or "completed" are loaded but filtered out. This means the bell count and the sidebar item count may differ from the total records in the API response.

### 10. formik.enableReinitialize in RescheduleReminderSidebar
`enableReinitialize: true` with a `useMemo` on `reminder?.notification_id` ensures the form re-populates when a different reminder is selected for rescheduling without remounting the component.

### 11. Date handling
All dates are sent to API as `moment(date).format("YYYY-MM-DD HH:mm:ss")`. Received dates are parsed via `moment(dateString).toDate()` for Calendar/TimePicker binding. Always use moment for date manipulation in this module.

### 12. Record dropdown in AddCommonReminderForm — edit mode auto-selection
When editing, `formik.setValues` sets `record: notification.reference_id` (the raw ID, not the record object). A separate `useEffect` then scans `recordsList` to find the matching object and sets `formik.values.record` to it properly. This two-step approach is necessary because records load asynchronously.

---

## 18. Language / i18n Keys Used

All text is sourced from `currentScreenLangData("common")` selector. The following keys are used across the module:

```
c.notifications         → "Notifications" (sidebar title)
c.no_notification       → "No notifications" (empty state)
c.assigned_to           → "Assigned to:"
c.by                    → "By"
c.complete_reminder     → "Complete Reminder" (sidebar title)
c.note                  → "Note"
c.write_remarks         → "Write remarks..." (placeholder)
c.reshedule_reminder    → "Reschedule Reminder" (sidebar title) [note: typo in key name]
c.set_reminders         → "Set Reminders" (tab label / sidebar title)
c.list                  → "List" (tab label)
c.title                 → "Title"
c.r_title               → "Title" (reminder-specific title label key)
c.message               → "Message"
c.reminder_date         → "Reminder Date"
c.reminder_time         → "Reminder Time"
c.assign_to             → "Assign To"
c.select_user           → "Select User" (singular, RescheduleReminderSidebar)
c.select_users          → "Select Users" (plural, Reminder.jsx / AddCommonReminderForm)
c.enter_title           → "Enter title" (placeholder)
c.enter_message         → "Enter message" (placeholder)
c.enter_note            → "Enter note" (placeholder)
c.select_date           → "Select date" (placeholder)
c.module                → "Module"
c.select_module         → "Select Module"
c.filter_status         → "Filter by Status"
c.filter_module         → "Filter by Module"
c.all_statuses          → "All Statuses"
c.purchase_order        → "Purchase Order"
c.sales_order           → "Sales Order"
c.sales_enquiry         → "Sales Enquiry"
c.customer              → "Customer"
c.vendor                → "Vendor"
c.record                → "Record"
c.update                → "Update"
c.cancel                → "Cancel"
c.reschedule            → "Reschedule"
c.add                   → "Add"
c.save_document         → "Save the document before creating reminders."
c.loading_reminders     → "Loading reminders..."
c.no_reminders          → "No reminders"
c.assigned_users        → "Assigned Users:" (in Reminder.jsx timeline)
c.reference_number      → (used in notification display)
```

---

*End of ReminderSummary.md — This document covers all files in the Reminder/Notification module as of the analysed codebase snapshot.*