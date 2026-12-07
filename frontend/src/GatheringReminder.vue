<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from "vue";
import { choiceFor, loadReminderChoices, reminderChoices, saveReminderChoice } from "./reminderChoices.ts";
import {
  LEAD_PRESETS, LEAD_UNITS, MAX_REMINDERS_PER_GATHERING, describeReminders, formatLeadShort, gatheringReminderError, leadError,
  reminderDelivery,
  sortLeadTimes, toMinutes, toggleLeadTime, type LeadUnit,
} from "./settings.ts";

// Per-gathering reminder times for the signed-in person only: up to three times, no reminder,
// or their default from Settings.
const props = defineProps<{ gathering: string; status: string; myResponse: string }>();

const editing = ref(false);
const draft = ref<number[]>([]);
const customAmount = ref(1);
const customUnit = ref<LeadUnit>("hours");
const saving = ref(false);
const error = ref("");

const choice = computed(() => choiceFor(props.gathering));
const summary = computed(() => describeReminders(choice.value, reminderChoices.defaultLeadMinutes));
const delivery = computed(() => reminderDelivery({ status: props.status, myResponse: props.myResponse, choice: choice.value, emailOn: reminderChoices.emailOn }));
const customMinutes = computed(() => toMinutes(Number(customAmount.value), customUnit.value));
const customError = computed(() => leadError(customMinutes.value));
const full = computed(() => draft.value.length >= MAX_REMINDERS_PER_GATHERING);
const editorId = computed(() => `reminder-editor-${props.gathering}`);

onMounted(() => { void loadReminderChoices(); });

async function open() {
  draft.value = sortLeadTimes(choice.value ?? [reminderChoices.defaultLeadMinutes]);
  error.value = "";
  editing.value = true;
  await nextTick();
  document.getElementById(editorId.value)?.querySelector<HTMLElement>("button")?.focus();
}

function toggle(minutes: number) {
  draft.value = toggleLeadTime(draft.value, minutes);
}

function addCustom() {
  if (customError.value || customMinutes.value === null) return;
  if (!draft.value.includes(customMinutes.value)) draft.value = toggleLeadTime(draft.value, customMinutes.value);
}

async function save(times: number[] | null) {
  saving.value = true;
  error.value = "";
  try {
    const failure = await saveReminderChoice(props.gathering, times);
    if (failure) { error.value = gatheringReminderError(failure); return; }
    editing.value = false;
  } catch {
    error.value = gatheringReminderError("NETWORK_ERROR");
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div class="gathering-reminder">
    <p class="summary">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
      <span><span class="visually-hidden">Your reminder: </span>{{ summary }}</span>
      <button v-if="!editing" type="button" class="link-button" :aria-controls="editorId" aria-expanded="false" @click="open">Change</button>
    </p>
    <p v-if="delivery" class="delivery">{{ delivery }}</p>

    <div v-if="editing" :id="editorId" class="editor" role="group" aria-label="Reminder times for this gathering">
      <p class="hint">Pick up to {{ MAX_REMINDERS_PER_GATHERING }} times. Only you see these.</p>
      <div class="chips">
        <button
          v-for="preset in LEAD_PRESETS" :key="preset.minutes" type="button" class="chip"
          :aria-pressed="draft.includes(preset.minutes)" :disabled="saving || (full && !draft.includes(preset.minutes))"
          @click="toggle(preset.minutes)"
        >{{ preset.label }}</button>
        <button
          v-for="minutes in draft.filter((time) => !LEAD_PRESETS.some((preset) => preset.minutes === time))" :key="`custom-${minutes}`"
          type="button" class="chip" aria-pressed="true" :disabled="saving" @click="toggle(minutes)"
        >{{ formatLeadShort(minutes) }}</button>
      </div>

      <div class="custom">
        <label class="visually-hidden" :for="`${editorId}-amount`">Custom amount</label>
        <input :id="`${editorId}-amount`" v-model.number="customAmount" type="number" inputmode="numeric" min="1" :max="LEAD_UNITS.find((item) => item.unit === customUnit)?.max" step="1" :disabled="saving || full" />
        <label class="visually-hidden" :for="`${editorId}-unit`">Unit</label>
        <select :id="`${editorId}-unit`" v-model="customUnit" :disabled="saving || full">
          <option v-for="item in LEAD_UNITS" :key="item.unit" :value="item.unit">{{ item.unit }}</option>
        </select>
        <button type="button" class="secondary small" :disabled="saving || full || !!customError" @click="addCustom">Add</button>
      </div>
      <p v-if="customError && !full" class="field-error"><span aria-hidden="true">✕</span> {{ customError }}</p>

      <p class="preview">{{ describeReminders(draft, reminderChoices.defaultLeadMinutes) }}</p>
      <p v-if="error" class="field-error" role="alert"><span aria-hidden="true">✕</span> {{ error }}</p>

      <div class="actions">
        <button type="button" class="small" :disabled="saving || !draft.length" @click="save(draft)">{{ saving ? "Saving…" : "Save" }}</button>
        <button type="button" class="secondary small" :disabled="saving" @click="save([])">No reminder</button>
        <button v-if="choice !== null" type="button" class="link-button" :disabled="saving" @click="save(null)">Use my default</button>
        <button type="button" class="link-button" :disabled="saving" @click="editing = false">Cancel</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Visual design study colors: teal selection and actions, muted slate text, rose errors. */
.gathering-reminder { margin: .5rem 0; }
.summary { display: flex; flex-wrap: wrap; align-items: center; gap: .4rem .5rem; margin: 0; color: #3d555b; font-size: .92rem; }
.summary svg { flex: none; width: 1rem; height: 1rem; fill: none; stroke: #0d6055; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.delivery { margin: .15rem 0 0 1.5rem; color: #526970; font-size: .85rem; }
button { margin: 0; }
.link-button { min-height: 2.25rem; padding: .2rem; background: none; color: #0d6055; font-weight: 700; text-decoration: underline; text-underline-offset: .15em; }
.link-button:hover { background: none; color: #084c43; }
.editor { display: grid; gap: .6rem; margin-top: .5rem; padding: .8rem; border: 1px solid #cbd9d4; border-radius: .45rem; background: #f8fbf9; }
.hint, .preview { margin: 0; color: #526970; font-size: .85rem; }
.preview { color: #172f35; font-weight: 700; }
.chips { display: flex; flex-wrap: wrap; gap: .4rem; }
.chip { min-height: 2.25rem; padding: .3rem .75rem; border: 1px solid #cbd9d4; border-radius: 999px; background: #fff; color: #172f35; font-size: .85rem; font-weight: 700; }
.chip:hover:not(:disabled) { background: #f3f7f4; }
.chip[aria-pressed="true"] { border-color: #0d6055; background: #e0eee9; color: #0d6055; }
.chip:disabled { opacity: .45; cursor: default; }
.custom { display: flex; flex-wrap: nowrap; align-items: center; gap: .4rem; }
.custom input { flex: none; width: 4.5rem; }
.custom input, .custom select { min-height: 2.25rem; padding: .3rem .5rem; border: 1px solid #849e98; border-radius: .35rem; background: #fff; font: inherit; font-size: 1rem; }
.custom select { flex: none; width: auto; }
.small { min-height: 2.25rem; padding: .3rem .8rem; font-size: .88rem; }
.actions { display: flex; flex-wrap: wrap; align-items: center; gap: .4rem .6rem; }
.field-error { margin: 0; color: #82382f; font-size: .85rem; font-weight: 700; }
.visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
