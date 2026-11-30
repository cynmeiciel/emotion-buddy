// P10 — Ghi nhanh quan sát (US-10, FR-30). Works offline: saved to SQLite + outbox, synced later.
import { router } from 'expo-router';
import { useState } from 'react';
import { ObservationForm } from '@shared/schemas.ts';
import type { Intensity, Observation, Place } from '@shared/types.ts';
import { OfflineStore } from '@/lib/db/offlineStore';
import { uuid } from '@/lib/device';
import { syncNow } from '@/lib/sync/syncEngine';
import { useChildren } from '@/hooks/useChildren';
import { useSession } from '@/stores/session';
import { Banner, Button, Field, Screen, Segmented } from '@/components/ui';

export default function ObservationScreen() {
  // TODO(SV2): editing an existing observation (id !== 'new') loads it from local/remote first.
  const { selected } = useChildren();
  const accountId = useSession((s) => s.session?.user.id)!;
  const [place, setPlace] = useState<Place | null>(null);
  const [what, setWhat] = useState('');
  const [before, setBefore] = useState('');
  const [after, setAfter] = useState('');
  const [intensity, setIntensity] = useState<Intensity | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const save = async () => {
    if (!selected) return;
    const now = new Date().toISOString();
    const o: Observation = {
      id: uuid(),
      child_id: selected.id,
      occurred_at: now,
      place,
      what: what.trim(),
      before_text: before.trim() || null,
      after_text: after.trim() || null,
      intensity,
      updated_at: now,
      deleted: false,
    };
    if (!ObservationForm.safeParse(o).success)
      return setErr('Hãy ghi "Chuyện gì xảy ra" (tối đa 300 ký tự).');
    await new OfflineStore(accountId).saveObservation(o);
    void syncNow(accountId, { childId: selected.id });
    router.back();
  };

  return (
    <Screen title="Ghi nhanh">
      <Segmented
        label="Ở đâu"
        value={place ?? ('' as Place)}
        onChange={setPlace}
        options={[
          { value: 'home', label: 'Nhà' },
          { value: 'school', label: 'Trường' },
          { value: 'outside', label: 'Bên ngoài' },
          { value: 'other', label: 'Khác' },
        ]}
      />
      <Field
        label="Chuyện gì xảy ra *"
        value={what}
        onChangeText={setWhat}
        maxLength={300}
        multiline
      />
      <Field label="Trước đó" value={before} onChangeText={setBefore} maxLength={300} />
      <Field label="Sau đó" value={after} onChangeText={setAfter} maxLength={300} />
      <Segmented
        label="Mức độ"
        value={intensity ?? ('' as Intensity)}
        onChange={setIntensity}
        options={[
          { value: 'mild', label: 'Nhẹ' },
          { value: 'moderate', label: 'Vừa' },
          { value: 'strong', label: 'Mạnh' },
        ]}
      />
      {err && <Banner tone="warn">{err}</Banner>}
      <Button label="Lưu" onPress={save} disabled={!what.trim() || !selected} />
    </Screen>
  );
}
