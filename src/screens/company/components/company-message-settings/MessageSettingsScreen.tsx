import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator, TextInput, TouchableOpacity } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSelector } from 'react-redux';
import { Surface } from 'react-native-paper';
import { WebView } from 'react-native-webview';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

import { currentScreenLangData, userTheme } from '@store';
import PageContainer from '@components/PageContainer';
import Breadcrumb from '@components/Breadcrumb';
import SegmentedControl from '@components/SegmentedControl';
import AppSwitch from '@components/AppSwitch';
import POSButton from '@components/POSButton';
import { AppText as Text } from '@components/AppText';
import { ROUTES } from '@constants/route-constants';
import { selectUser } from '@/src/screens/auth/authSlice';
import { CommonStyles } from '@/src/styles/common-styles';
import { getMessageSettings, updateMessageSettings } from '../../companyService';

// Same screens as web Company Settings → Message Settings (WhatsApp) / Email Settings.
// Backend: GET / PUT /companies/message-settings/:company_id

type Channel = 'whatsapp' | 'email';
const VARIABLE_REGEX = /\{\{\s*(\w+)\s*\}\}/g;
const AUDIENCES = ['customer', 'vendor', 'user'];
const FIELDS = {
  whatsapp: { enabled: 'whatsapp_enabled', body: 'whatsapp_template', defaultBody: 'default_template' },
  email: { enabled: 'email_enabled', body: 'email_template', defaultBody: 'default_email_template', subject: 'email_subject', defaultSubject: 'default_email_subject' },
} as const;

const escapeHtml = (s: string) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// {{variable}} → sample value (email: escape values like the backend does, HTML variables stay HTML)
const fillSamples = (template: string, variables: any[], html = false) => {
  const byKey: Record<string, any> = {};
  variables.forEach(v => { byKey[v.key] = v; });
  return String(template || '').replace(VARIABLE_REGEX, (_m, key) => {
    const v = byKey[key];
    if (!v) return '';
    return html && !v.html ? escapeHtml(v.sample) : v.sample;
  });
};

// WhatsApp formatting (*bold* _italic_ ~strike~) → nested <Text>
const WhatsAppText = ({ text }: { text: string }) => {
  const parts = String(text).split(/(\*[^*\n]+\*|_[^_\n]+_|~[^~\n]+~)/g);
  return (
    <Text style={styles.waText}>
      {parts.map((p, i) => {
        if (/^\*[^*]+\*$/.test(p)) return <Text key={i} style={[styles.waText, { fontWeight: '700' }]}>{p.slice(1, -1)}</Text>;
        if (/^_[^_]+_$/.test(p)) return <Text key={i} style={[styles.waText, { fontStyle: 'italic' }]}>{p.slice(1, -1)}</Text>;
        if (/^~[^~]+~$/.test(p)) return <Text key={i} style={[styles.waText, { textDecorationLine: 'line-through' }]}>{p.slice(1, -1)}</Text>;
        return p;
      })}
    </Text>
  );
};

export default function MessageSettingsScreen({ channel }: { channel: Channel }) {
  const { id } = useLocalSearchParams();
  const profile = useSelector(selectUser);
  const company_id = id ? String(id) : String(profile?.default_company_id || '');
  const t: any = useSelector(currentScreenLangData('company')) || {};
  const selectedTheme = useSelector(userTheme);
  const primary = selectedTheme?.primary || '#00457A';

  const isEmail = channel === 'email';
  const fields: any = FIELDS[channel];
  const channelLabel = isEmail ? (t.email || 'Email') : (t.whatsapp || 'WhatsApp');

  const [saved, setSaved] = useState<any>(null);
  const [draft, setDraft] = useState<any>(null);
  const [audience, setAudience] = useState('customer');
  const [saving, setSaving] = useState(false);
  const selections = useRef<Record<string, { start: number; end: number }>>({});
  const lastFocused = useRef<Record<string, 'body' | 'subject'>>({});

  const load = async () => {
    try {
      const res = await getMessageSettings(company_id);
      const data = res?.data || res;
      setSaved(data);
      setDraft(JSON.parse(JSON.stringify(data)));
    } catch (e: any) {
      Toast.show({ type: 'error', text1: e?.message || 'Failed to load settings' });
    }
  };
  useEffect(() => { if (company_id) load(); }, [company_id]); // eslint-disable-line react-hooks/exhaustive-deps

  const isDirty = useMemo(() => !!draft && JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved]);

  const updateAudience = (value: boolean) =>
    setDraft((p: any) => ({ ...p, audiences: { ...p.audiences, [audience]: { ...p.audiences[audience], [fields.enabled]: value } } }));
  const updateEvent = (event_key: string, changes: any) =>
    setDraft((p: any) => ({ ...p, events: p.events.map((e: any) => (e.event_key === event_key ? { ...e, ...changes } : e)) }));

  // Insert {{variable}} at the cursor of the last focused field (subject or body)
  const insertVariable = (event: any, key: string) => {
    const field = isEmail ? (lastFocused.current[event.event_key] || 'body') : 'body';
    const name = field === 'subject' ? fields.subject : fields.body;
    const value = event[name] || '';
    const sel = selections.current[`${event.event_key}:${field}`] || { start: value.length, end: value.length };
    updateEvent(event.event_key, { [name]: value.slice(0, sel.start) + `{{${key}}}` + value.slice(sel.end) });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await updateMessageSettings(company_id, {
        audiences: draft.audiences,
        events: draft.events.map(({ event_key, email_enabled, whatsapp_enabled, whatsapp_template, email_subject, email_template }: any) =>
          ({ event_key, email_enabled, whatsapp_enabled, whatsapp_template, email_subject, email_template })),
      });
      const data = res?.data || res;
      setSaved(data);
      setDraft(JSON.parse(JSON.stringify(data)));
      Toast.show({ type: 'success', text1: t.settings_saved || 'Settings saved successfully' });
    } catch (e: any) {
      Toast.show({ type: 'error', text1: e?.message || t.failed_to_update_settings || 'Failed to update settings' });
    } finally {
      setSaving(false);
    }
  };

  const title = isEmail ? (t.email_settings || 'Email Settings') : (t.message_settings || 'Message Settings');
  const breadcrumb = [
    { label: t.master || 'Master', route: ROUTES.MAIN.DASHBOARD },
    { label: t.companies || 'Companies', route: ROUTES.MAIN.COMPANY },
    { label: title },
  ];

  if (!draft) {
    return (
      <PageContainer title={title}>
        <View style={[CommonStyles.screenContainer, CommonStyles.centerContent]}>
          <ActivityIndicator size="large" color={primary} />
        </View>
      </PageContainer>
    );
  }

  const master = draft.audiences[audience];
  const events = draft.events.filter((e: any) => e.audience === audience && e.channels.includes(channel));
  const allLabel = isEmail ? (t.all_emails || 'All Emails') : (t.all_messages || 'All Messages');

  return (
    <PageContainer title={title} onSubmit={isDirty ? handleSave : undefined} isSubmitLoading={saving} submitDisabled={!isDirty || saving}>
      <ScrollView contentContainerStyle={[CommonStyles.screenContent, { paddingBottom: 60 }]} keyboardShouldPersistTaps="handled">
        <Breadcrumb paths={breadcrumb} />

        <SegmentedControl
          value={audience}
          onSelect={setAudience}
          options={AUDIENCES.map(a => ({ value: a, label: t[a] || a.charAt(0).toUpperCase() + a.slice(1) }))}
        />

        {/* Master switch: off = every message below is off */}
        <Surface style={CommonStyles.card} elevation={1}>
          <View style={CommonStyles.switchRow}>
            <Text style={CommonStyles.switchLabel}>{allLabel} ({channelLabel})</Text>
            <AppSwitch value={!!master[fields.enabled]} onValueChange={updateAudience} />
          </View>
        </Surface>

        {!events.length && <Text style={styles.muted}>{isEmail ? (t.no_emails || 'No emails for this section yet.') : (t.no_messages || 'No messages for this section yet.')}</Text>}

        {events.map((event: any) => {
          const variables = event.variables.filter((v: any) => v.channels.includes(channel));
          const active = master[fields.enabled] && event[fields.enabled];
          const body = event[fields.body] || '';
          const isCustom = body.trim() !== String(event[fields.defaultBody] || '').trim()
            || (isEmail && String(event[fields.subject] || '').trim() !== String(event[fields.defaultSubject] || '').trim());

          return (
            <Surface key={event.event_key} style={CommonStyles.card} elevation={1}>
              <View style={CommonStyles.switchRow}>
                <Text style={CommonStyles.cardTitle}>{t[`event_${event.event_key}`] || event.label}</Text>
                <AppSwitch value={!!event[fields.enabled]} onValueChange={(v) => updateEvent(event.event_key, { [fields.enabled]: v })} />
              </View>
              {!master[fields.enabled] && <Text style={styles.muted}>{t.blocked_by_master || `Turned off by ${allLabel}`}</Text>}

              <View style={{ opacity: active ? 1 : 0.5 }}>
                {/* Variable chips */}
                <View style={styles.chips}>
                  {variables.map((v: any) => (
                    <TouchableOpacity key={v.key} style={[styles.chip, { borderColor: primary }]} onPress={() => insertVariable(event, v.key)}>
                      <Text style={[styles.chipText, { color: primary }]}>+ {t[`var_${v.key}`] || v.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {isEmail && (
                  <>
                    <Text style={styles.label}>{t.subject || 'Subject'}</Text>
                    <TextInput
                      style={styles.input}
                      value={event[fields.subject] || ''}
                      onFocus={() => { lastFocused.current[event.event_key] = 'subject'; }}
                      onSelectionChange={(e) => { selections.current[`${event.event_key}:subject`] = e.nativeEvent.selection; }}
                      onChangeText={(v) => updateEvent(event.event_key, { [fields.subject]: v })}
                    />
                  </>
                )}

                <Text style={styles.label}>{isEmail ? (t.html_body || 'Email body (HTML)') : (t.message || 'Message')}</Text>
                <TextInput
                  style={[styles.input, styles.multiline, isEmail && styles.code]}
                  multiline
                  value={body}
                  autoCapitalize="none"
                  autoCorrect={!isEmail}
                  onFocus={() => { lastFocused.current[event.event_key] = 'body'; }}
                  onSelectionChange={(e) => { selections.current[`${event.event_key}:body`] = e.nativeEvent.selection; }}
                  onChangeText={(v) => updateEvent(event.event_key, { [fields.body]: v })}
                />

                {/* Live preview with sample data */}
                <Text style={styles.label}>{t.preview || 'Preview'}</Text>
                {isEmail ? (
                  <View style={styles.emailPreview}>
                    <Text style={styles.subjectLine} numberOfLines={1}>{t.subject || 'Subject'}: {fillSamples(event[fields.subject], variables)}</Text>
                    <WebView originWhitelist={['*']} source={{ html: fillSamples(body, variables, true) }} style={{ height: 420 }} javaScriptEnabled={false} />
                  </View>
                ) : (
                  <View style={styles.waChat}>
                    <View style={styles.waBubble}><WhatsAppText text={fillSamples(body, variables)} /></View>
                  </View>
                )}

                {isCustom && (
                  <POSButton
                    label={t.reset_to_default || 'Reset to default'}
                    variant="outlined"
                    style={{ marginTop: 10, alignSelf: 'flex-start' }}
                    onPress={() => updateEvent(event.event_key, isEmail
                      ? { [fields.body]: event[fields.defaultBody], [fields.subject]: event[fields.defaultSubject] }
                      : { [fields.body]: event[fields.defaultBody] })}
                  />
                )}
              </View>
            </Surface>
          );
        })}

        {isDirty && (
          <View style={styles.unsaved}>
            <MaterialCommunityIcons name="information-outline" size={16} color="#B45309" />
            <Text style={styles.unsavedText}>{t.unsaved_changes || 'Unsaved changes - tap save'}</Text>
          </View>
        )}
      </ScrollView>
    </PageContainer>
  );
}

const styles = StyleSheet.create({
  muted: { fontSize: 12, color: '#64748B', marginVertical: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  chip: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: '#FFFFFF' },
  chipText: { fontSize: 12, fontWeight: '600' },
  label: { fontSize: 13, fontWeight: '700', color: '#334155', marginTop: 12, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 14, color: '#1E293B', backgroundColor: '#FFFFFF' },
  multiline: { minHeight: 160, textAlignVertical: 'top' },
  code: { fontFamily: 'monospace', fontSize: 12, minHeight: 220 },
  waChat: { backgroundColor: '#EFEAE2', borderRadius: 10, padding: 12 },
  waBubble: { alignSelf: 'flex-start', maxWidth: '92%', backgroundColor: '#FFFFFF', borderRadius: 8, borderTopLeftRadius: 0, padding: 8 },
  waText: { fontSize: 14, color: '#111B21', lineHeight: 20 },
  emailPreview: { borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, overflow: 'hidden' },
  subjectLine: { fontSize: 13, fontWeight: '600', color: '#111827', padding: 8, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  unsaved: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  unsavedText: { fontSize: 12, color: '#B45309' },
});
