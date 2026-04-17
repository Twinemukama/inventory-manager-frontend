<script setup>
import { ref, computed } from 'vue'
import ItemList from './ItemList.vue'
import PendingRequests from './PendingRequests.vue'
import { useAuth } from '../store/auth'

const tab = ref('items')
const { user } = useAuth()

function isAdmin() {
	if (!user.value) return false
	const role = (user.value.role || '').toString().toLowerCase()
	return (
		role === 'admin' ||
		role === 'superadmin' ||
		role === 'super_admin' ||
		role === 'super-admin' ||
		user.value.isAdmin === true ||
		user.value.isSuperAdmin === true
	)
}

const tabs = computed(() => {
	const base = [{ id: 'items', label: 'Inventory' }]
	if (isAdmin()) base.push({ id: 'pending', label: 'Pending Requests' })
	return base
})
</script>

<template>
	<div class="tabs-container">
		<div class="tabs" role="tablist" aria-label="Dashboard Tabs">
			<button
				v-for="t in tabs"
				:key="t.id"
				:class="['tab-btn', { active: tab === t.id }]"
				@click="tab = t.id"
				role="tab"
				:aria-selected="tab === t.id"
			>
				{{ t.label }}
			</button>
		</div>

		<div class="tab-content">
			<ItemList v-if="tab === 'items'" />
			<PendingRequests v-else-if="tab === 'pending'" />
		</div>
	</div>
</template>

<style scoped>
.tabs-container { max-width: 1200px; margin: 0 auto; padding: 24px; }
.tabs { display: flex; gap: 12px; justify-content: center; margin-bottom: 16px }
.tab-btn { background: none; border: none; padding: 10px 20px; font-weight: 600; cursor: pointer; color: var(--primary-text); position: relative; }
.tab-btn.active { color: var(--primary-accent); }
.tab-btn.active::after { content: ''; position: absolute; left: 12%; right: 12%; bottom: -6px; height: 4px; background: var(--primary-accent); border-radius: 2px; }
.tab-content { background: var(--primary-bg); padding: 18px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.06); }
</style>