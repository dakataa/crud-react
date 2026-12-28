# Changelog

## 2.3.0 — 2026-12-28

### What's new

- **Form fields by name.** `FormFieldProvider` provides a direct child of the current
  form view to its content by `name`. With `optional`, a missing field hides the
  markup around it as well. `FormViewProvider` still accepts a custom `view`.
- **Conditional data loading.** `GetDataByAction` accepts `actionRequest: null` and
  `GetData` accepts `path: null` when there is nothing to load. With `preserve: false`
  the previous results are cleared as soon as the request changes, instead of staying
  until the new ones arrive. The default behavior is unchanged.

### Fixes

- **`autoFocus` in modals.** A field with `autoFocus` now receives the focus when its
  modal opens. Before, the browser ignored it because the modal was still hidden. The
  modal still appears shortly after its backdrop; the delay is now part of the CSS
  animation and can be changed with `--animation-keyframes-delay`.
- **`onClose` after a quick close.** A modal closed within 0.1 seconds of opening now
  calls `onClose` as well.

## 2.2.0 — 2026-12-24

### What's new

- **Check granted actions.** `IsActionGranted` renders its children only when the
  current list or view response grants the named action. `useActionGranted()` gives
  the same check as `isActionGranted(name)` for building action lists. Both read
  `action` from the nearest data provider, so the result follows the backend's
  authorization for that response.
- **Money without trailing zeros.** `Money` accepts `maxPrecision` to show more
  decimals only when the amount has them. For example, `precision={2} maxPrecision={4}`
  shows `1.5` as `$1.50` and `1.2345` as `$1.2345`. Without `maxPrecision`, amounts
  are shown with exactly `precision` decimals.
- **Close button on alerts.** An alert opened with `allowClose: true` shows an X in
  its top right corner. The X closes the alert and calls `onResult` with `close: true`,
  while `isConfirmed` and `isDenied` stay `false`. Alerts without `allowClose` look and
  behave as before.
- **Responsive lists.** `AutoView` shows the list as a table from a breakpoint up and
  as a list of items below it. The breakpoint is `md` by default and can be changed
  with the `breakpoint` prop or `config.options.AutoView.breakpoint`. `List` still uses
  `GridView` unless a list puts `AutoView` in its content. `useMediaQuery()` is exported
  as well.
- **Sort dropdown.** `SortView` sorts a list by one or more of its sortable fields from
  a dropdown, for lists shown without column headers. `List` has a new empty `sort`
  block next to the filter for it. `useSort()` gives the same data and actions for
  custom controls, and the grid column headers now use it.

### Fixes

- Changing the sort on one grid column keeps the sorting on other columns. Before,
  clicking a column header dropped every other column's sort.
- An alert opened while the previous alert is closing now appears. Before, an alert
  opened from an async `onResult`, for example to report the result of a request,
  stayed hidden.
- Alerts opened over a modal now dim the modal behind them, and the alert stays on top.
- A link can be clicked again after a request to its address finishes. Before, a
  `Link` rendered while that request was loading kept blocking clicks after the
  request finished. For example, a page that loads a list could not open the same
  list from a menu link.

### Compatibility

- A nested `ConfigProvider` now merges `options` per component. Before, a nested
  provider that set any `options` replaced all of the parent's options.
- `Money` with a `precision` lower than the currency's usual decimals now rounds to
  `precision`. Before, `precision={0}` still showed up to the currency's decimals, for
  example `1.5` as `$1.5`; now it shows `$2`. Add `maxPrecision` to keep the old output.

## 2.1.0 — 2026-11-27

### What's new

- **Detect modal context.** The new `useIsModal()` hook tells a component whether
  it belongs to a modal. It works in loaded CRUD views, directly rendered modals
  and nested modals, including portal content. The page behind an open modal
  still receives `false`.
- **Automatic modal layout.** `Modify` now detects modal context when its `modal`
  prop is omitted, choosing the modal layout and embedded-form behavior automatically.
  Explicit `modal={true}` and `modal={false}` still take priority.
- **Object actions in CRUD views.** `ViewType.action` lists the actions the backend
  authorizes for the displayed object. An empty array means no actions are available.

### Fixes

- `Button` with `autoDisableOnInvalid` checks form validity without firing `invalid`
  events during the check. Native validation on submission remains unchanged.

### Compatibility

- `dakataa/crud` v2.1.0 adds the `action` array to standard view responses.
  Earlier versions omit it. If you construct a `ViewType` yourself, for example
  in a custom response or a test fixture, include `action: []` when no actions are available.

## 2.0.0 — 2026-11-04

Forms now keep unsaved edits when fields are hidden and shown again, and better
handle validation and server responses. This release also improves translations,
lists and error handling. Custom integrations need the API updates below.

Changes since `1.0.10`.

### What's new

- **Forms remember edits.** Field values and added or removed collection rows survive
  unmounting. Server responses preserve newer edits made while saving.
- **React to individual field changes.** Use `useFormField` for custom controls,
  `useFormValue` / `useFormValues` to watch values, and `useFormErrors` for errors.
  `useFormState` watches form status; `onStateChange` exposes it to parent components.
- **More control over saving and errors.** `Form.onSubmit(data, submission, runtime)`
  provides a snapshot of submitted values and access to the form API. Handle failures
  with `GetData.onError`, `GetData.throwOnError` or `CrudForm.onError`.
  Redirects wait for asynchronous `CrudForm.onSuccess` handlers.
- **Easier form customization.** `FormGroup` and `FormField` accept `optional` for
  fields that may be absent. Error components accept HTML and accessibility attributes.
  Schema attributes such as `class`, `for` and `readonly` are converted to React names.
- **Shared helpers and translations.** Export `choiceToken`, `choiceList`,
  `selectionTokens` and `resolveAttribute`. `config.translate` handles form labels,
  help text, placeholders, accessible labels and choice group labels.
- **More display options.** Add configurable timezone, customizable pagination and
  list/action helpers for embedded views.

### Fixes

- Validation responses preserve edited values and update untouched fields with new
  backend defaults. Programmatic changes are available immediately to submission
  and `getFormData()`.
- Compound filters and choice groups keyed by identifiers work correctly.
- Sorting stays consistent across Activity tab changes, without duplicate handlers.
- List item actions work when no permission is declared.
- Canceled requests no longer cause unhandled request-abort errors.
- Modals share animations and play them in reverse when closing.

### Breaking changes

- **Dependencies:** `@dakataa/requester` now requires **^3.0.0** instead of **^2.0.3**.
  React and React DOM remain at **^19.2.3**.
- **Form context:** `UseForm()` returns `{ store, apiRef, elementRef }` instead of
  `[[state, dispatch], formRef, elementRef]`. Read status with `useFormState()` and
  change values through `apiRef.current`. `FormRef` remains supported.
- **Field values:** `FormViewType` and `options.data` / `value` / `checked` describe
  initial values. Use setters for later updates; changing `view.data` has no effect.
  Bind custom validation with `useFormField(view, constraints)` and `field.change()`.
- **Removed APIs:** `FormAction`, `dispatch`, `FormState.response`,
  `UseFormView().setRendered`, `UseFormView().setErrorRendered` and `Choice.prototype`.
  Keep response data in application state. Collection prototypes still use
  `FormViewType.prototype`.
- **Translations:** replace translation templates with `config.translate`.
  Custom templates can call `UseTranslate()`.
- **Action and list contexts:** use `actionRequest` / `setActionRequest` instead of
  `action` / `setAction`. Pass `actionRequest` to `CurrentActionRequestProvider` and
  `GetDataByAction`. `ListProvider` now reads data from the data context, not a `data` prop.

Renamed public exports:

| Before                     | Now                               |
| -------------------------- | --------------------------------- |
| `Action`                   | `ActionLink`                      |
| `OnClickAction`            | `ActionRequestType`               |
| `CurrentActionProvider`    | `CurrentActionRequestProvider`    |
| `CurrentActionProviderRef` | `CurrentActionRequestProviderRef` |
| `UseCurrentAction`         | `UseCurrentActionRequest`         |
| `GetDataByActionProps`     | `GetDataByActionRequestProps`     |
| `ListContextType`          | `ListContextPropsType`            |

### Upgrading from v1

1. Update `@dakataa/crud-react` to `^2.0.0` and `@dakataa/requester` to `^3.0.0`.
2. Apply the API changes above. For custom forms, follow the
   [Form API migration guide](https://github.com/dakataa/crud-react/blob/2.0.0/src/component/form/README.md#migration-from-v1).
3. Check saving, validation, conditional fields, collections, translations, filters,
   sorting and modal navigation in your application.

Native controls still submit normally. Use `useFormField` to preserve custom control
values across unmounts. Unmounted and disabled controls are excluded from `FormData`.
