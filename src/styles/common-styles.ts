import { StyleSheet } from 'react-native';
import { theme } from '@theme';
import { userTheme } from '@store';

export const selectedTheme = userTheme;

export const CommonStyles = StyleSheet.create({

  // ─── Screen / Container ──────────────────────────────────────────────────────

  screenContainer: {
    flex: 1,
    backgroundColor: theme.colors.surface,
  },
  screenContent: {
    paddingTop: theme.spacing.s,
    paddingBottom: theme.spacing.s,
    padding: theme.spacing.m,
  },
  screenContentWithTabBar: {
    padding: theme.spacing.m,
    paddingBottom: 96,
  },
  // flex: 1 shorthand — replaces: flex1, flexBtn, tabContent, previewScroll
  flex1: {
    flex: 1,
  },
  // Full-screen centered — replaces: centerContainer, loadingState (near-dup)
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Loader overlay — kept separate: uses absoluteFillObject + zIndex, distinct purpose
  loaderOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },

  // ─── Layout Primitives ───────────────────────────────────────────────────────

  // replaces: centerContent
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
  },
  // replaces: rowAlignCenter, checkboxRow, ruleRow, previewHeader (near-dups: row + alignItems center)
  rowAlignCenter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  // replaces: rowSpaceBetween, sectionHeaderRow (sectionHeaderRow added marginBottom — kept as variant)
  rowSpaceBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  // Section header row with spacing — kept separate: marginBottom is structural
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.m,
  },

  // ─── Cards ───────────────────────────────────────────────────────────────────

  // General-purpose card — replaces: card, loadingCard (near-dup, loadingCard added center alignment)
  card: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.roundness,
    padding: theme.spacing.m,
    marginBottom: theme.spacing.m,
  },
  // Elevated surface card — kept separate: has elevation + overflow:hidden, no padding
  surfaceCard: {
    backgroundColor: theme.colors.background,
    borderRadius: 12,
    elevation: 2,
    overflow: 'hidden',
  },
  // Header identity card (avatar + text row) — replaces: headerCard
  headerCard: {
    flexDirection: 'row',
    paddingVertical: theme.spacing.s, 
    paddingHorizontal: theme.spacing.m, 
    marginBottom: theme.spacing.s,
    alignItems: 'center',
    padding: theme.spacing.m,
    backgroundColor: theme.colors.background,
    borderRadius: theme.roundness,
  },
  headerText: {
    flex: 1,
    marginLeft: theme.spacing.m,
  },
  // Info / vendor card — kept separate: distinct bg color (#F8FAFC) and border color
  infoCard: {
    marginBottom: theme.spacing.m,
    paddingHorizontal: theme.spacing.m,
    paddingVertical: theme.spacing.s,
    backgroundColor: theme.colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  // White card used in forms/modals — replaces: formCard, authCard (near-dups on bg+radius)
  formCard: {
    padding: theme.spacing.m,
    borderRadius: 16,
    backgroundColor: '#fff',
    marginBottom: theme.spacing.m,
  },

  // ─── Typography ──────────────────────────────────────────────────────────────

  // Large screen/tab title — replaces: tabTitle
  tabTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: theme.colors.onSurface,
    marginBottom: theme.spacing.m,
  },
  // Primary page title — replaces: title
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: theme.colors.onSurface,
  },
  // Section heading — replaces: sectionTitle, sectionTitleText (near-dups: same size/weight, minor color diff)
  // Canonical: uses theme.colors.secondary (matches dashboard usage)
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.secondary,
    marginVertical: theme.spacing.m,
  },
  // Card / sub-section title — replaces: cardTitle, formCardTitle (near-dup: same weight/size, minor color diff)
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.secondary,
    marginBottom: theme.spacing.s,
  },
  // User display name
  name: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.onSurface,
  },
  // Secondary/muted body text — replaces: email, cashBankLabel, metaText (near-dups: fontSize 12-14, #666-#6B7280)
  // Kept at fontSize:13 as a neutral mid-point
  metaText: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  // Inline muted text without margin (for list items/dropdowns)
  nameText: {
    fontSize: 12,
    color: '#64748b',
  },
  // Helper/error text below inputs — replaces: errorText, helperErrorText (exact dup on properties)
  errorText: {
    color: theme.colors.error,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  // Success/verified inline text
  verifiedText: {
    color: '#10B981',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  // Required field asterisk
  required: {
    color: theme.colors.error,
  },
  // Muted emphasized text (section descriptions, sub-labels)
  mutedText: {
    fontWeight: '600',
    color: '#374151',
  },
  // Placeholder text color
  placeholderText: {
    color: '#9CA3AF',
  },
  // Selected item color
  selectedText: {
    color: theme.colors.primary,
    fontWeight: '500',
  },
  // Disabled text color — replaces: disabledText
  disabledText: {
    color: '#6B7280',
  },
  // Hint/caption text
  loadingText: {
    marginTop: theme.spacing.s,
    color: '#6B7280',
    textAlign: 'center',
  },

  // ─── Dividers ────────────────────────────────────────────────────────────────

  dividerVertical: {
    width: 1,
    backgroundColor: theme.colors.outline,
    marginHorizontal: theme.spacing.m,
  },
  // replaces: subtleDivider, companyHeader (borderBottom serves same visual rule purpose)
  subtleDivider: {
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },

  // ─── Forms ───────────────────────────────────────────────────────────────────

  // Form section wrapper (bordered card)
  formSection: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.s,
    borderRadius: 12,
    // borderWidth: 1,
    // borderColor: theme.colors.outline,
    marginBottom: theme.spacing.m,
  },
  formTitle: {
    fontWeight: '600',
    color: theme.colors.onSurface,
    marginBottom: theme.spacing.m,
  },
  // replaces: formGroup
  formGroup: {
    marginBottom: theme.spacing.s,
  },
  // replaces: formGroupLarge, filterSection, inputContainer (near-dups: all marginBottom ~m/16)
  formGroupLarge: {
    marginBottom: theme.spacing.m,
  },
  // replaces: formActions, editActions (near-dup: editActions is row+gap+alignItems center, formActions is row+gap+marginTop)
  // Both kept: formActions is a submit row (marginTop); editActions is an inline action row (alignItems)
  formActions: {
    flexDirection: 'row',
    gap: theme.spacing.s,
    marginTop: theme.spacing.s,
  },
  editActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.s,
  },
  formRow: {
    flexDirection: 'row',
    gap: 12,
  },

  // ─── Labels ──────────────────────────────────────────────────────────────────

  // replaces: fieldLabel, formLabel (near-dup: fontSize 13-14, same weight/color intent)
  // Canonical: fontSize 14, theme color for full accessibility
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.onSurface,
    marginBottom: 6,
  },
  labelStyle: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.secondary,
    marginBottom: 6,
  },
  // replaces: label
  label: {
    fontWeight: '500',
    color: theme.colors.onSurface,
    marginBottom: 6,
    marginLeft: 4,
  },
  // replaces: labelRow, checkRow (near-dup: both row+alignItems+marginBottom; checkRow has fixed 16px margin)
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  // Kept separate: checkRow has larger marginBottom (16) which is intentional checkbox spacing
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },

  // ─── Inputs ──────────────────────────────────────────────────────────────────

  // Full bordered text input — replaces: textInput
  textInput: {
    height: 44,
    borderWidth: 1,
    borderColor: theme.colors.outline,
    borderRadius: 8,
    paddingHorizontal: theme.spacing.m,
    backgroundColor: '#FFFFFF',
  },
  // Background-only input (used inside surfaces) — replaces: input, inputSpaced (near-dup, inputSpaced adds marginBottom:4)
  input: {
    marginBottom: 6,
    backgroundColor: 'white',
    height: 38,
    fontSize: 13,
  },
  // Disabled state overlay — replaces: disabledInput, disabledEditorWrapper (near-dup background/border colors)
  disabledInput: {
    backgroundColor: '#F9FAFB',
    borderColor: '#E5E7EB',
    color: '#6B7280',
  },
  // Error state for inputs
  inputError: {
    borderColor: theme.colors.error,
    backgroundColor: '#fef2f2',
  },
  // Filter / search input — kept separate: uses borderWidth 1.5, fontSize 15, distinct styling
  filterInput: {
    height: 38,
    borderWidth: 1.5,
    borderColor: theme.colors.outline,
    borderRadius: 10,
    paddingHorizontal: theme.spacing.s,
    fontSize: 15,
    color: theme.colors.onSurface,
    backgroundColor: theme.colors.background,
  },
  // Responsive field width for tablets
  fieldContainer: {
    width: '100%',
    marginBottom: 20,
  },
  tabletField: {
    width: '48%',
  },

  // ─── Buttons ─────────────────────────────────────────────────────────────────

  // Generic full-width action button — replaces: btn
  btn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // replaces: actionBtn, logoutBtn (exact dup on properties)
  outlinedBtn: {
    borderRadius: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: theme.colors.outline,
  },
  btnCancel: {
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.outline,
  },
  btnSubmit: {
    backgroundColor: theme.colors.primary,
  },
  // replaces: btnCancelText, btnSubmitText (same font props, only color differs — kept as two named tokens)
  btnCancelText: {
    color: theme.colors.onSurface,
    fontWeight: '600',
    fontSize: 14,
  },
  btnSubmitText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  // Pill / chip button — replaces: pillButton
  pillButton: {
    minHeight: 42,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.outline,
    paddingHorizontal: theme.spacing.m,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Icon-only square button — replaces: iconBtn
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.outline,
  },
  // Icon box (smaller, for decorative icon containers) — replaces: iconBox
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Save/submit button with elevation
  saveButton: {
    borderRadius: 8,
    elevation: 2,
  },
  saveButtonLabel: {
    paddingVertical: 4,
    fontSize: 16,
    fontWeight: 'bold',
  },

  // ─── Modals ──────────────────────────────────────────────────────────────────

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
  },
  modalContent: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.roundness,
    overflow: 'hidden',
  },
  modalScroll: {
    maxHeight: 400,
    padding: 16,
  },
  modalHeaderBtn: {
    paddingHorizontal: 8,
  },
  modalHeaderBtnText: {
    fontWeight: '700',
    fontSize: 16,
  },

  // ─── Sections & Spacing ──────────────────────────────────────────────────────

  sectionHeader: {
    marginTop: theme.spacing.l,
    marginBottom: theme.spacing.s,
  },
  sectionBlock: {
    marginTop: theme.spacing.m,
    paddingTop: theme.spacing.m,
  },
  logoutSection: {
    marginTop: theme.spacing.m,
  },
  profileField: {
    width: '100%',
    marginBottom: theme.spacing.xs,
  },
  infoIcon: {
    marginLeft: 6,
  },
  actions: {
    gap: theme.spacing.s,
  },
  // Horizontal row of action icons (e.g., edit/delete) — replaces: actionIconRow, headerActions (near-dup: both row+gap; headerActions adds alignItems)
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  actionIconRow: {
    flexDirection: 'row',
    gap: 8,
  },

  // ─── Status / Badges ─────────────────────────────────────────────────────────

  statusBadge: {
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: 'hidden',
  },
  statusPending: {
    backgroundColor: '#FEE2E2',
    color: '#DC2626',
  },
  statusExecuted: {
    backgroundColor: '#DCFCE7',
    color: '#16A34A',
  },
  badge: {
    backgroundColor: '#e2e8f0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#475569',
  },

  // ─── Pill / Tag Selectors ────────────────────────────────────────────────────

  pill: {
    paddingHorizontal: theme.spacing.m,
    paddingVertical: theme.spacing.s,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.outline,
    marginRight: theme.spacing.s,
    marginBottom: theme.spacing.s,
  },
  pillText: {
    color: theme.colors.onSurface,
    fontWeight: '700',
  },
  pillTextActive: {
    color: '#FFFFFF',
  },

  // ─── Grids ───────────────────────────────────────────────────────────────────

  // replaces: colorGrid, optionGrid, permissionGrid (exact dup: all row+wrap+gap)
  // Use for any wrapped flex-row grid with small gap
  wrapGrid: {
    flexDirection: 'row',
    flexWrap: "wrap",
    gap: theme.spacing.s,
  },
  // Permission grid uses xs gap — kept separate
  permissionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
  },
  permissionGridItem: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '48%',
    marginBottom: theme.spacing.xs,
  },
  quickLinksGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -theme.spacing.xs,
    marginBottom: theme.spacing.s,
  },
  quickLinksGridWide: {
    marginBottom: theme.spacing.m,
  },
  quickLinkCell: {
    paddingHorizontal: theme.spacing.xs,
  },
  quickLinkCellNarrow: {
    width: '50%',
  },
  quickLinkCellWide: {
    width: '25%',
  },
  checkboxContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.m,
    marginTop: 4,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkboxLabel: {
    fontSize: 14,
    color: theme.colors.onSurface,
    marginLeft: -4,
  },

  // ─── Dashboard Widgets ───────────────────────────────────────────────────────

  cashBankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderRadius: theme.roundness,
    padding: theme.spacing.m,
    marginBottom: theme.spacing.m,
    borderWidth: 1,
    borderColor: theme.colors.outline,
  },
  cashBankItem: {
    flex: 1,
    alignItems: 'center',
  },
  cashBankLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  cashBankValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.onSurface,
  },

  // ─── Tab Bar ─────────────────────────────────────────────────────────────────

  tabBarStyle: {
    paddingTop: 6,
    paddingBottom: 8,
    backgroundColor: theme.colors.background,
    borderTopColor: theme.colors.outline,
  },
  tabBarLabelStyle: {
    fontWeight: '700',
  },
  // Custom horizontal tab bar (non-native)
  tabBarContainer: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  tabBarContent: {
    paddingHorizontal: 10,
  },
  tabItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  tabText: {
    fontSize: 14,
    color: '#64748b',
  },

  // ─── Segmented Control ───────────────────────────────────────────────────────

  segmentedContainer: {
    paddingHorizontal: theme.spacing.l,
    paddingVertical: theme.spacing.s,
    backgroundColor: theme.colors.background,
  },
  segmentedWrapper: {
    flexDirection: 'row',
    width: '100%',
  },
  segment: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    backgroundColor: 'white',
    padding: theme.spacing.s,
  },
  firstSegment: {
    borderTopLeftRadius: 10,
    borderBottomLeftRadius: 10,
  },
  lastSegment: {
    borderTopRightRadius: 10,
    borderBottomRightRadius: 10,
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '600',
  },
  segmentTextActive: {
    color: 'white',
  },

  // ─── Switch Row ──────────────────────────────────────────────────────────────

  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.s,
    paddingHorizontal: theme.spacing.s,
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.outline,
    marginTop: theme.spacing.s,
    marginBottom: theme.spacing.m,
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.onSurface,
  },
  switchSubtext: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },

  // ─── Color Picker ────────────────────────────────────────────────────────────

  colorButton: {
    width: 44,
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorButtonSelected: {
    borderWidth: 2,
  },
  colorSwatch: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorTick: {
    color: '#FFFFFF',
    fontWeight: '900',
  },

  // ─── Logo / Image Upload ─────────────────────────────────────────────────────

  logoBox: {
    minHeight: 120,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: theme.colors.primary,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.m,
  },
  logoIcon: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  logoPreview: {
    width: '100%',
    height: 86,
    marginBottom: theme.spacing.s,
  },
  logoHint: {
    marginTop: theme.spacing.xs,
    color: '#6B7280',
    textAlign: 'center',
  },
  logoCard: {
    backgroundColor: 'transparent',
    marginBottom: 20,
  },

  // ─── Rich Text Editor ────────────────────────────────────────────────────────

  editorWrapper: {
    borderWidth: 1.5,
    borderColor: theme.colors.outline,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: theme.colors.surface,
  },
  disabledEditorWrapper: {
    backgroundColor: '#F9FAFB',
    borderColor: '#E5E7EB',
  },
  richToolbar: {
    backgroundColor: '#f3f4f6',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.outline,
  },
  richEditor: {
    minHeight: 180,
  },

  // ─── Filter Panel ────────────────────────────────────────────────────────────

  filterWrap: {
    paddingHorizontal: theme.spacing.m,
    paddingBottom: theme.spacing.s,
    backgroundColor: '#fff',
  },
  filterContent: {
    padding: theme.spacing.m,
    paddingBottom: theme.spacing.xl,
  },

  // ─── Info Card (Vendor/Detail) ───────────────────────────────────────────────

  infoCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  infoCardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
  },
  infoCardSubtitle: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 2,
  },
  infoCardDetails: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 12,
  },
  infoCardDetailText: {
    fontSize: 14,
    color: '#475569',
    marginBottom: 4,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
    width: 100,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
    flex: 1,
  },

  // ─── Company Selector ────────────────────────────────────────────────────────

  companyRow: {
    borderRadius: 8,
    padding: theme.spacing.m,
    marginBottom: theme.spacing.xs,
    borderWidth: 1,
    borderColor: 'transparent',
    flexDirection: 'row'
  },
  companyRowActive: {
    borderColor: theme.colors.primary,
    backgroundColor: 'rgba(27, 160, 155, 0.06)',
  },
  companyIcon: {
    marginRight: theme.spacing.s,
  },
  companyTextWrap: {
    flex: 1,
    paddingRight: theme.spacing.s,
  },
  companyName: {
    color: theme.colors.onSurface,
    fontWeight: '800',
  },
  companyMeta: {
    color: '#6B7280',
    fontSize: 12,
    marginTop: 3,
  },
  companySection: {
    marginTop: 16,
  },
  companyNameText: {
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  noStoresText: {
    fontStyle: 'italic',
    color: '#9CA3AF',
    marginLeft: 32,
  },

  // ─── Store Select Trigger ────────────────────────────────────────────────────

  storeSelectTrigger: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: 'white',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginTop: 8,
  },
  selectAllText: {
    fontWeight: 'bold',
  },

  // ─── Dropdown Items ──────────────────────────────────────────────────────────

  dropdownItemContent: {
    paddingVertical: 2,
  },
  codeText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.colors.onSurface,
  },

  // ─── Rules / Password Policy ─────────────────────────────────────────────────

  rulesContainer: {
    marginTop: 8,
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  ruleText: {
    fontSize: 12,
    marginLeft: 8,
    fontWeight: '500',
  },

  // ─── Loading States ──────────────────────────────────────────────────────────

  // Inline loading card (centered, within a scroll) — distinct from centerContainer (no flex:1)
  loadingCard: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.roundness,
    padding: theme.spacing.m,
    marginBottom: theme.spacing.m,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Full-section loading placeholder
  loadingState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.l,
  },
  // Loading container used in modals/bottom-sheets
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ─── Preview (Print/Invoice) ─────────────────────────────────────────────────

  selectionArea: {
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  previewContent: {
    padding: 16,
    paddingBottom: 40,
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
    marginRight: 8,
  },
  footer: {
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },

  // ─── Table Column Widths (Tally / Ledger) ────────────────────────────────────

  colSn: { width: 40, textAlign: 'center' },
  colDesc: { flex: 1, paddingLeft: 8 },
  colQty: { width: 70, textAlign: 'center' },
  colRate: { width: 80, textAlign: 'right' },
  colAmount: { width: 90, textAlign: 'right', paddingRight: 8 },

  // ─── Tally Print Template ────────────────────────────────────────────────────

  tallyContainer: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#000',
    margin: 10,
  },
  tallyHeader: {
    borderBottomWidth: 1,
    borderBottomColor: '#000',
    paddingVertical: 5,
    alignItems: 'center',
  },
  tallyTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  tallyInfoGrid: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#000',
  },
  tallyCol: {
    flex: 1,
    padding: 5,
  },
  tallyBorderRight: {
    borderRightWidth: 1,
    borderRightColor: '#000',
  },
  tallySubRow: {
    flexDirection: 'row',
    flex: 1,
  },
  tallySubCol: {
    flex: 1,
    padding: 5,
  },
  tallySubRowBorderTop: {
    borderTopWidth: 1,
    borderTopColor: '#000',
    padding: 5,
  },
  tallyTableContainer: {
    minHeight: 150,
  },
  tallyTableHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#000',
    paddingVertical: 2,
  },
  tallyTableRow: {
    flexDirection: 'row',
    paddingVertical: 2,
  },
  tallyTableTotal: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#000',
    borderBottomWidth: 1,
    borderBottomColor: '#000',
    paddingVertical: 4,
    marginTop: 'auto',
  },
  tallyTableText: {
    fontSize: 10,
    color: '#000',
    paddingHorizontal: 4,
  },
  tallyFooter: {
    flexDirection: 'row',
    padding: 5,
  },
  tallyFooterCol: {
    flex: 2,
  },
  tallySignature: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
  },
  tallySmallText: {
    fontSize: 9,
    color: '#000',
  },
  tallyBoldText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#000',
  },
  sigSpace: {
    height: 30,
  },

  // ─── Thermal Print Template ──────────────────────────────────────────────────

  thermalWrapper: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  thermalContainer: {
    backgroundColor: '#fff',
    width: 250,
    padding: 10,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  thermalHeader: {
    alignItems: 'center',
    marginBottom: 5,
  },
  thermalCompanyName: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  thermalAddress: {
    fontSize: 10,
    textAlign: 'center',
    color: '#444',
  },
  thermalDashLine: {
    fontSize: 12,
    color: '#000',
    letterSpacing: 1,
    marginVertical: 2,
  },
  thermalInvoiceType: {
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  thermalInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  thermalSmallText: {
    fontSize: 10,
  },
  thermalTableHeader: {
    flexDirection: 'row',
    marginBottom: 2,
  },
  thermalTableText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  thermalItemRow: {
    flexDirection: 'row',
    marginVertical: 2,
  },
  thermalTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  thermalTotalLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  thermalTotalValue: {
    fontSize: 11,
  },
  thermalGrandTotal: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  thermalFooter: {
    marginTop: 15,
    alignItems: 'center',
  },
  thermalFooterText: {
    fontSize: 9,
    color: '#666',
    textAlign: 'center',
  },

  // ─── Standard Invoice Template ───────────────────────────────────────────────

  templateContainer: {
    backgroundColor: '#fff',
    padding: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    margin: 6,
  },
  templateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  templateCompanyInfo: {
    flex: 1,
  },
  templateCompanyName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1a202c',
  },
  templateCompanyAddress: {
    fontSize: 11,
    color: '#4a5568',
    marginTop: 1,
  },
  templateInvoiceTitleContainer: {
    alignItems: 'flex-end',
  },
  templateInvoiceTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2d3748',
  },
  templateInvoiceNumber: {
    fontSize: 11,
    color: '#718096',
  },
  templateDivider: {
    height: 1,
    backgroundColor: '#edf2f7',
    marginVertical: 6,
  },
  templateDetailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  templateDetailColumn: {
    flex: 1,
  },
  templateDetailLabel: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#718096',
    textTransform: 'uppercase',
  },
  templateDetailValue: {
    fontSize: 12,
    color: '#2d3748',
    fontWeight: '600',
  },
  templateTableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f8fafc',
    paddingVertical: 5,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  templateTableRow: {
    flexDirection: 'row',
    paddingVertical: 4,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  templateTableText: {
    fontSize: 10.5,
    color: '#475569',
  },
  templateTableTextBold: {
    fontWeight: 'bold',
  },
  templateColItem: { flex: 2 },
  templateColQty: { flex: 1, textAlign: 'center' },
  templateColRate: { flex: 1, textAlign: 'right' },
  templateColAmount: { flex: 1, textAlign: 'right' },
  templateCalculationSection: {
    marginTop: 8,
    alignItems: 'flex-end',
  },
  templateCalcRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '50%',
    marginVertical: 1,
  },
  templateCalcLabel: {
    fontSize: 11,
    color: '#64748b',
  },
  templateCalcValue: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  templateTotalRow: {
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingTop: 3,
    marginTop: 3,
  },
  templateTotalLabel: {
    fontSize: 12.5,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  templateTotalValue: {
    fontSize: 12.5,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  templateFooter: {
    marginTop: 10,
    alignItems: 'center',
  },
  templateThanksText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#475569',
  },
  proformaBadge: {
    backgroundColor: '#ebf8ff',
    paddingVertical: 4,
    alignItems: 'center',
    marginBottom: 10,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#90cdf4',
  },
  proformaText: {
    color: '#2b6cb0',
    fontWeight: 'bold',
    letterSpacing: 2,
    fontSize: 12,
  },
  noteTitle: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#4a5568',
    width: '100%',
  },
  noteText: {
    fontSize: 10,
    color: '#718096',
    width: '100%',
    marginTop: 4,
  },

  // ─── Auth Module ─────────────────────────────────────────────────────────────

  authContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  authScrollContent: {
    flexGrow: 1,
    padding: 20,
    justifyContent: 'center',
  },
  authLogoContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  authLogo: {
    width: 200,
    height: 80,
  },
  authCard: {
    padding: 24,
    borderRadius: 16,
    backgroundColor: '#ffffff',
  },
  authTitle: {
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  authSubtitle: {
    textAlign: 'center',
    color: '#666',
    marginBottom: 24,
  },
  authForm: {
    width: '100%',
  },
  authInput: {
    marginBottom: 4,
    backgroundColor: '#ffffff',
  },
  authErrorText: {
    color: '#e24545',
    fontSize: 12,
    marginBottom: 12,
    marginLeft: 4,
  },
  authForgot: {
    alignSelf: 'flex-end',
    marginBottom: 24,
  },
  authButton: {
    borderRadius: 10,
    marginBottom: 16,
  },
  authButtonContent: {
    paddingVertical: 8,
  },
  authDividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
  },
  authDivider: {
    flex: 1,
    height: 1,
    backgroundColor: '#E0E0E0',
  },
  authDividerText: {
    marginHorizontal: 16,
    color: '#999',
  },
  authOtpButton: {
    borderRadius: 10,
    borderColor: '#1ba09b',
  },
  authFooter: {
    marginTop: 40,
    alignItems: 'center',
  },
  authCopyright: {
    color: '#999',
  },
  authButtonRow: {
    flexDirection: 'row',
    marginTop: 16,
  },
  authOtpSection: {
    marginTop: 8,
  },
  authOtpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  authOtpInput: {
    width: 45,
    height: 50,
    borderWidth: 1.5,
    borderRadius: 8,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: 'bold',
    backgroundColor: '#F8F9FD',
  },
  authResendContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  authTimerText: {
    color: '#999',
  },
  authResendLink: {
    color: '#1ba09b',
    fontWeight: 'bold',
  },
  authListContainer: {
    marginBottom: 24,
  },
  authListItem: {
    paddingVertical: 1,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  authBackButton: {
    borderRadius: 10,
  },
});