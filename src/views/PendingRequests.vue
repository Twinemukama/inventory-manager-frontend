<template>
  <div class="pending">
    <h1 class="title">Pending Requests</h1>
    <div v-if="loading" class="loading">Loading...</div>
    <div v-else>
      <div v-if="!requests || requests.length === 0" class="empty">No pending requests.</div>
      <table v-else class="requests-table">
        <thead>
              <tr>
                <th>User Name</th>
                <th>Email</th>
                <th>Company</th>
                <th>Type</th>
                <th>Status</th>
                <th>Note</th>
                <th>Requested At</th>
                <th>Actions</th>
              </tr>
        </thead>
        <tbody>
          <tr v-for="req in requests" :key="getId(req)">
            <td>{{ displayUser(req) }}</td>
            <td>{{ displayEmailOrId(req) }}</td>
            <td>{{ displayCompanyOrId(req) }}</td>
            <td>{{ getType(req) }}</td>
            <td>{{ getStatus(req) }}</td>
            <td>{{ req.note || req.Note || '-' }}</td>
            <td>{{ formatDate(req.requested_at || req.requestedAt || req.RequestedAt || req.created_at || req.createdAt) }}</td>
            <td>
              <template v-if="getStatus(req) === 'pending'">
                <button class="accept" @click="respond(getId(req), 'accepted')" :disabled="actionLoading === getId(req)">Accept</button>
                <button class="reject" @click="respond(getId(req), 'rejected')" :disabled="actionLoading === getId(req)">Reject</button>
              </template>
              <span v-else class="muted">No actions</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { fetchPendingRequests, respondToRequest, fetchUserById, fetchCompanyById } from '../api/pendingRequests'
import { showToast } from '../helpers/toast'

const requests = ref([])
const loading = ref(true)
const actionLoading = ref(null)

function formatDate(s) {
  if (!s) return ''
  // accept Date or timestamp or string
  const d = new Date(s)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleString()
}

function displayUser(req) {
  // prefer explicit user_name/UserName, then nested user object
  if (req.user_name) return req.user_name
  if (req.UserName) return req.UserName
  if (req.user && (req.user.name || req.user.username)) return req.user.name || req.user.username
  // fallback to IDs
  const uid = req.user_id || req.UserID || req.user || req.userId || req.UserId
  return `User #${uid || 'unknown'}`
}

function displayEmailOrId(req) {
  if (req.user_email) return req.user_email
  if (req.UserEmail) return req.UserEmail
  if (req.user && req.user.email) return req.user.email
  const uid = req.user_id || req.UserID || req.user || req.userId || req.UserId
  return `#${uid || 'unknown'}`
}

function displayCompanyOrId(req) {
  if (req.target_name) return req.target_name
  if (req.TargetName) return req.TargetName
  if (req.company && req.company.name) return req.company.name
  const cid = req.target_id || req.TargetID || req.target || req.targetId || req.TargetId
  return `#${cid || 'unknown'}`
}

function getId(req) {
  return req.id || req.ID || req.request_id || req.RequestID || req.requestId || req.RequestId || req._id || null
}

function getStatus(req) {
  return req.status || req.Status || 'unknown'
}

function getType(req) {
  return req.type || req.Type || req.Type || ''
}

async function loadRequests() {
  loading.value = true
  try {
    const data = await fetchPendingRequests()
    const raw = Array.isArray(data) ? data : (data.pending_requests || [])

    // Enrich requests with user and company info when only IDs are present
    const reqs = await Promise.all(raw.map(async (r) => {
      const enriched = { ...r }
      // user info
      if ((!r.user || !r.user.name) && (r.user_id || r.UserID || r.UserId)) {
        const uid = r.user_id || r.UserID || r.UserId
        const u = await fetchUserById(uid)
        if (u) enriched.user = u
      }
      // company info
      if ((!r.company || !r.company.name) && (r.target_id || r.TargetID || r.TargetId)) {
        const cid = r.target_id || r.TargetID || r.TargetId
        const c = await fetchCompanyById(cid)
        if (c) enriched.company = c
      }
      return enriched
    }))

    requests.value = reqs
  } catch (err) {
    showToast('Failed to load pending requests', 'error')
    requests.value = []
  } finally {
    loading.value = false
  }
}

async function respond(id, status) {
  actionLoading.value = id
  try {
    await respondToRequest(id, status)
    showToast('Request processed', 'success')
    await loadRequests()
  } catch (err) {
    showToast('Failed to process request', 'error')
  } finally {
    actionLoading.value = null
  }
}

onMounted(loadRequests)
</script>

<style scoped>
.pending { max-width: 1000px; margin: 36px auto; padding: 20px; background: var(--primary-bg); color: var(--primary-text); border-radius: 8px; box-shadow: 0 2px 6px rgba(0,0,0,0.06); }
.title { text-align: center; font-size: 1.6rem; margin-bottom: 12px }
.loading, .empty { text-align: center; margin: 20px 0 }
.requests-table { width: 100%; border-collapse: collapse }
.requests-table th, .requests-table td { padding: 10px; border-bottom: 1px solid var(--border-color); text-align: left }
.requests-table th { background: var(--primary-bg-opposite); color: var(--primary-text-opposite) }
.accept { background: #2ecc40; color: #fff; border: none; padding: 6px 10px; border-radius: 5px; margin-right: 8px; cursor: pointer }
.reject { background: #e74c3c; color: #fff; border: none; padding: 6px 10px; border-radius: 5px; cursor: pointer }
.accept:disabled, .reject:disabled { opacity: 0.6; cursor: not-allowed }
</style>
