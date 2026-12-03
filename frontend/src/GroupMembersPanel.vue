<script setup lang="ts">
import { computed, ref } from "vue";
import { api } from "./api.ts";

const props = defineProps<{ group: string; name: string; owner: string; currentUser: string; busy: boolean }>();
const emit = defineEmits<{ changed: [] }>();
const members = ref<{ user: string; username: string }[]>([]);
const selected = ref<string[]>([]);
const search = ref("");
const loading = ref(false);
const saving = ref(false);
const loaded = ref(false);
const error = ref("");
const message = ref("");
const editing = ref(false);
const nameDraft = ref("");
const isOwner = computed(() => props.owner === props.currentUser);
const disabled = computed(() => props.busy || saving.value);
const visibleMembers = computed(() => members.value.filter((member) => member.username.toLowerCase().includes(search.value.trim().toLowerCase())));

async function load() {
  loading.value = true;
  error.value = "";
  try {
    const result = await api.groups.members({ group: props.group });
    if ("error" in result) {
      members.value = [];
      selected.value = [];
      loaded.value = false;
      error.value = "Could not load members. Your group access may have changed. Try refreshing.";
    } else {
      members.value = result.accounts;
      selected.value = selected.value.filter((username) => result.accounts.some((member) => member.username === username && member.user !== props.owner));
      loaded.value = true;
    }
  } catch { error.value = "Could not reach the server. Try refreshing members."; }
  finally { loading.value = false; }
}

async function removeSelected() {
  const names = [...selected.value];
  if (!names.length || !confirm(`Remove ${names.join(", ")} from ${props.name}?`)) return;
  saving.value = true;
  message.value = "";
  error.value = "";
  let removed = 0;
  try {
    for (const username of names) {
      const result = await api.groups.remove({ group: props.group, username });
      if ("error" in result) {
        error.value = "Could not remove the next person. Membership or your permissions may have changed.";
        break;
      }
      removed++;
      selected.value = selected.value.filter((name) => name !== username);
    }
  } catch { error.value = "Connection lost. Refresh members before retrying; the last removal may have succeeded."; }
  finally {
    message.value = `${removed} member${removed === 1 ? "" : "s"} removed.`;
    const removalError = error.value;
    await load();
    if (removalError) error.value = removalError;
    saving.value = false;
    emit("changed");
  }
}

async function rename() {
  saving.value = true;
  error.value = "";
  message.value = "";
  try {
    const result = await api.groups.rename({ group: props.group, name: nameDraft.value.trim() });
    if ("error" in result) { error.value = "Could not rename this group. Enter a name and check that you still own an active group."; return; }
    editing.value = false;
    message.value = "Group renamed.";
    emit("changed");
  } catch { error.value = "Could not reach the server. Refresh the group before retrying."; }
  finally { saving.value = false; }
}
</script>

<template>
  <details class="members-panel" @toggle="($event.target as HTMLDetailsElement).open && !loaded && load()">
    <summary>Members and group details</summary>
    <p v-if="message" role="status">{{ message }}</p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <button type="button" class="secondary" :disabled="disabled || loading" @click="load">{{ loading ? 'Loading members…' : 'Refresh members' }}</button>
    <template v-if="loaded">
      <label :for="`member-search-${group}`">Search members</label>
      <input :id="`member-search-${group}`" v-model="search" type="search" placeholder="Search by username" />
      <p v-if="!visibleMembers.length">No members match this search.</p>
      <ul class="members-list">
        <li v-for="member in visibleMembers" :key="member.user">
          <label v-if="isOwner && member.user !== owner" class="member-choice">
            <input v-model="selected" type="checkbox" :value="member.username" :disabled="disabled || loading" />
            <span>{{ member.username }}</span>
          </label>
          <span v-else>{{ member.username }}{{ member.user === owner ? ' (owner)' : '' }}{{ member.user === currentUser ? ' (you)' : '' }}</span>
        </li>
      </ul>
      <template v-if="isOwner">
        <p v-if="selected.length" role="status">{{ selected.length }} selected across all search results.</p>
        <button type="button" class="secondary" :disabled="disabled || loading || !selected.length" @click="removeSelected">Remove selected members ({{ selected.length }})</button>
      </template>
    </template>
    <template v-if="isOwner">
      <button v-if="!editing" type="button" class="secondary" :disabled="disabled" @click="nameDraft = name; editing = true">Rename group</button>
      <form v-else @submit.prevent="rename">
        <label :for="`rename-${group}`">Group name</label>
        <input :id="`rename-${group}`" v-model="nameDraft" :disabled="disabled" maxlength="80" required />
        <div class="button-row">
          <button type="submit" :disabled="disabled || !nameDraft.trim()">Save name</button>
          <button type="button" class="secondary" :disabled="disabled" @click="editing = false">Cancel rename</button>
        </div>
      </form>
    </template>
  </details>
</template>

<style scoped>
.members-panel { margin-top: .8rem; }
summary { cursor: pointer; color: #0d6055; font-weight: 700; }
label { display: block; margin-top: .75rem; }
.members-list { padding: 0; margin: .75rem 0; list-style: none; }
.members-list li { min-height: 2.75rem; display: flex; align-items: center; overflow-wrap: anywhere; }
.member-choice { display: flex; align-items: center; gap: .65rem; margin: 0; cursor: pointer; }
.member-choice input { width: 1.25rem; height: 1.25rem; flex: none; margin: 0; }
.error { color: #82382f; }
.secondary { margin-right: 5px;}
</style>
