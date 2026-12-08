<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { api } from "./api.ts";
import { addDays, dayOpeningBlocks, isToday, selectedIntervals, startOfWeek, type CalendarOpening } from "./calendar.ts";
import { toLocalInput } from "./repeat.ts";

// A week calendar under the proposal and edit forms. It has no time of its own: it shows and edits
// the form's From/Until values (v-model:start / v-model:end), so the fields and the calendar can
// never disagree. Shading shows only times when you and all chosen invitees are free, from the same
// request and privacy rule as Find a time with selected members; nobody's own schedule is shown.
const props = defineProps<{ start: string; end: string; group: string; invitees: string[]; busy?: boolean; label: string }>();
const emit = defineEmits<{ "update:start": [value: string]; "update:end": [value: string] }>();

const SLOTS = Array.from({ length: 48 }, (_, slot) => slot);
const week = ref(startOfWeek(props.start ? new Date(props.start) : new Date()));
const days = computed(() => Array.from({ length: 7 }, (_, index) => addDays(week.value, index)));
const weekLabel = computed(() => `${days.value[0]!.toLocaleDateString(undefined, { month: "short", day: "numeric" })} – ${days.value[6]!.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}`);
const free = ref<{ start: string; end: string }[]>([]);
const freeError = ref("");
const scroller = ref<HTMLElement>();
const drag = ref<{ pointer: number; day: number; slot: number; endSlot: number } | null>(null);

const chosen = computed<CalendarOpening[]>(() => {
  const start = props.start ? new Date(props.start) : null;
  const end = props.end ? new Date(props.end) : null;
  return start && end && start < end ? [{ opening: "chosen", start: start.toISOString(), end: end.toISOString(), audiences: [] }] : [];
});
const chosenBlocks = computed(() => days.value.map((day) => dayOpeningBlocks(chosen.value, day)));
const freeBlocks = computed(() => {
  const intervals = free.value.map((item, index) => ({ opening: `free-${index}`, start: item.start, end: item.end, audiences: [] }));
  return days.value.map((day) => dayOpeningBlocks(intervals, day));
});

// Follow the chosen time when it is typed into the fields or filled from Find a time.
watch(() => props.start, (value) => {
  const date = value ? new Date(value) : null;
  if (!date || !Number.isFinite(date.getTime())) return;
  const target = startOfWeek(date);
  if (target.getTime() !== week.value.getTime()) week.value = target;
  void nextTick(() => scrollToHour(date.getHours()));
});

let request = 0;
watch([() => props.group, () => props.invitees.join(","), week], async () => {
  const id = ++request;
  free.value = [];
  freeError.value = "";
  if (!props.group || !props.invitees.length) return;
  try {
    const result = await api.openings["selected-overlap"]({
      group: props.group, invitees: [...props.invitees], duration: 1,
      from: week.value.toISOString(), to: addDays(week.value, 7).toISOString(),
    });
    if (id !== request) return;
    if ("error" in result) freeError.value = "Shared free time isn't available for these people right now.";
    else free.value = result.overlaps as { start: string; end: string }[];
  } catch {
    if (id === request) freeError.value = "OpenTime could not load shared free time.";
  }
}, { immediate: true });

function scrollToHour(hour: number) {
  const container = scroller.value;
  if (container) container.scrollTop = Math.max(0, (hour - 1) / 24) * (container.scrollHeight - 40);
}

function slotTime(slot: number): string {
  return new Date(2000, 0, 1, 0, slot * 30).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

function startDrag(event: PointerEvent, day: number, slot: number) {
  if (props.busy || !event.isPrimary || event.button !== 0) return;
  event.preventDefault();
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  drag.value = { pointer: event.pointerId, day, slot, endSlot: slot };
}

function moveDrag(event: PointerEvent) {
  if (!drag.value || drag.value.pointer !== event.pointerId) return;
  const column = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-picker-day]");
  if (!column || Number(column.dataset.pickerDay) !== drag.value.day) return;
  const bounds = column.getBoundingClientRect();
  drag.value.endSlot = Math.max(0, Math.min(47, Math.floor((event.clientY - bounds.top) / bounds.height * 48)));
}

function endDrag(event: PointerEvent) {
  if (!drag.value || drag.value.pointer !== event.pointerId) return;
  const { day, slot, endSlot } = drag.value;
  drag.value = null;
  choose(day, Math.min(slot, endSlot), Math.max(slot, endSlot));
}

function choose(day: number, firstSlot: number, lastSlot: number) {
  const [interval] = selectedIntervals(week.value, day, day, firstSlot, lastSlot) ?? [];
  if (!interval) return;
  emit("update:start", toLocalInput(new Date(interval.start)));
  emit("update:end", toLocalInput(new Date(interval.end)));
}

function selecting(day: number, slot: number) {
  const current = drag.value;
  return !!current && current.day === day && slot >= Math.min(current.slot, current.endSlot) && slot <= Math.max(current.slot, current.endSlot);
}

function blockStyle(block: { startMinute: number; endMinute: number }) {
  return { top: `${block.startMinute / 1440 * 100}%`, height: `${(block.endMinute - block.startMinute) / 1440 * 100}%` };
}
</script>

<template>
  <div class="time-picker" role="group" :aria-label="label">
    <div class="picker-heading">
      <div class="picker-legend">
        <span><i class="swatch free-swatch" aria-hidden="true"></i> All of you are free</span>
        <span><i class="swatch chosen-swatch" aria-hidden="true"></i> Chosen time</span>
      </div>
      <div class="week-navigation" aria-label="Calendar week">
        <button type="button" class="secondary week-arrow" aria-label="Previous week" :disabled="busy" @click="week = addDays(week, -7)">&#8592;</button>
        <strong aria-live="polite">{{ weekLabel }}</strong>
        <button type="button" class="secondary week-arrow" aria-label="Next week" :disabled="busy" @click="week = addDays(week, 7)">&#8594;</button>
      </div>
    </div>
    <p class="picker-hint">
      Drag on a day to pick the time, or type it above.
      <template v-if="freeError"> {{ freeError }}</template>
      <template v-else-if="!group || !invitees.length"> Choose who to invite to see when you're all free.</template>
    </p>
    <div ref="scroller" class="calendar-scroll picker-scroll" tabindex="0" :aria-label="`${label}: week of ${weekLabel}`">
      <div class="calendar-grid" @pointermove="moveDrag" @pointerup="endDrag" @pointercancel="drag = null">
        <div class="calendar-header">
          <div class="calendar-corner">Time</div>
          <div v-for="day in days" :key="day.toISOString()" class="calendar-day" :class="{ today: isToday(day) }">
            <span>{{ day.toLocaleDateString(undefined, { weekday: "short" }) }}</span>
            <strong>{{ day.toLocaleDateString(undefined, { month: "short", day: "numeric" }) }}</strong>
          </div>
        </div>
        <div class="calendar-body">
          <div class="calendar-times">
            <div v-for="slot in SLOTS" :key="slot" class="calendar-time" :class="{ half: slot % 2 }">{{ slotTime(slot) }}</div>
          </div>
          <div v-for="(day, dayIndex) in days" :key="day.toISOString()" class="calendar-column" :data-picker-day="dayIndex">
            <div v-for="slot in SLOTS" :key="slot" class="calendar-cell" :class="{ selecting: selecting(dayIndex, slot), half: slot % 2 }">
              <button
                type="button" class="calendar-slot" :disabled="busy"
                :aria-label="`Choose ${day.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} at ${slotTime(slot)}`"
                @pointerdown="startDrag($event, dayIndex, slot)" @click="$event.detail === 0 && choose(dayIndex, slot, slot)"
              ></button>
            </div>
            <span v-for="block in freeBlocks[dayIndex]" :key="block.opening.opening" class="picker-free" :style="blockStyle(block)" aria-hidden="true"></span>
            <span v-for="block in chosenBlocks[dayIndex]" :key="block.opening.opening" class="picker-chosen" :style="blockStyle(block)">Chosen</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Same grid as the other calendars (shared styles); teal = everyone free, amber outline = chosen. */
.time-picker { display: grid; gap: .5rem; margin-top: .5rem; min-width: 0; }
.picker-heading { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem 1rem; }
.picker-legend { display: flex; flex-wrap: wrap; gap: .4rem 1rem; color: #526970; font-size: .85rem; }
.picker-legend span { display: inline-flex; align-items: center; gap: .35rem; }
.swatch { display: inline-block; width: .9rem; height: .9rem; border-radius: .2rem; }
.free-swatch { background: #16675f; }
.chosen-swatch { border: 2px solid #e3b45a; background: #fff8e6; }
.picker-hint { margin: 0; color: #526970; font-size: .85rem; }
.picker-scroll { max-height: 22rem; }
.week-navigation .week-arrow { margin: 0; }
.picker-free { position: absolute; left: 0; right: 0; z-index: 1; background: rgb(22 103 98 / .85); pointer-events: none; }
.picker-chosen {
  position: absolute; left: 6%; right: 6%; z-index: 2; padding: .1rem .3rem; border: 2px solid #e3b45a; border-radius: .25rem;
  background: rgb(255 248 230 / .9); color: #5b4510; font-size: .68rem; font-weight: 700; pointer-events: none; overflow: hidden;
}
</style>
