<template>
  <div class="signupFormdiv">
    <h2 class="signupTitle">Sign Up</h2>
    <form @submit.prevent="handleSignup" class="space-y-4">
      <input v-model="username" type="text" placeholder="Name" class="signupName" />
      <input v-model="email" type="email" placeholder="Email" class="signUpemail" />
      <input v-model="password" type="password" placeholder="Password" class="signupPassword" />

      <div class="companyOption">
        <label>
          <input type="radio" value="new" v-model="companyChoice" />
          Create a new company
        </label>
        <label>
          <input type="radio" value="join" v-model="companyChoice" />
          Join existing company
        </label>
      </div>

      <input
        v-if="companyChoice === 'new'"
        v-model="companyName"
        type="text"
        placeholder="Company Name"
        class="signupCompany"
      />

      <select
        v-if="companyChoice === 'join'"
        v-model.number="companyId"
        class="signupCompany"
      >
        <option disabled value="">Select a company</option>
        <option
          v-for="c in companies"
          :key="c.id ?? c.ID ?? c.Id"
          :value="c.id ?? c.ID ?? c.Id"
        >
          {{ c.Name || c.name }}
        </option>
      </select>

      <button type="submit" class="signupBtn">Sign Up</button>
    </form>

    <p class="mt-4 text-sm text-gray-600">
      Already have an account? <router-link to="/login" class="text-blue-500">Login</router-link>
    </p>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { signupUser, fetchCompanies } from '../api/auth'
import { showToast } from "../helpers/toast"
import { useAuth } from '../store/auth'
import { useRouter } from 'vue-router'

const username = ref('')
const email = ref('')
const password = ref('')
const companyChoice = ref('new')
const companyName = ref('')
const companyId = ref('')
const companies = ref([])

const { setToken } = useAuth()
const router = useRouter()

onMounted(async () => {
  try {
    companies.value = await fetchCompanies()
  } catch (err) {
    console.error("Failed to fetch companies", err)
  }
})

const handleSignup = async () => {
  try {
    let payload = {
      username: username.value,
      email: email.value,
      password: password.value,
    }

    // If creating a new company, enforce that the company name is provided and unique
    if (companyChoice.value === 'new') {
      const name = (companyName.value || '').trim()
      if (!name) {
        showToast('Please provide a company name', 'error')
        return
      }
      // case-insensitive uniqueness check against loaded companies
      const exists = companies.value.some(c => (c.Name || c.name || '').toLowerCase() === name.toLowerCase())
      if (exists) {
        showToast('Company name already exists. Please choose another name or select it from the list.', 'error')
        return
      }
      payload.companyName = name
    } else {
      // joining an existing company: ensure a company is selected and attach its id
      const selected = companyId.value
      if (selected === '' || selected === null || selected === undefined) {
        showToast('Please select a company to join', 'error')
        return
      }
      const idNum = Number(selected)
      if (Number.isNaN(idNum) || idNum <= 0) {
        showToast('Please select a valid company to join', 'error')
        return
      }
      // ensure the selected id actually exists in the loaded companies
      const match = companies.value.find(c => (c.id ?? c.ID ?? c.Id) === idNum)
      if (!match) {
        showToast('Selected company not found. Please reload the page and try again.', 'error')
        return
      }
      payload.companyId = idNum
      // explicitly avoid sending companyName so backend will not create a new company
      delete payload.companyName
    }

  const res = await signupUser(payload)
  console.debug("Signup response:", res)

    // If joining an existing company, backend will create the user (unverified)
    // and create a pending request. Detect that and instruct the user to wait.
    if (companyChoice.value === 'join') {
      const status = (res.status || '').toString().toLowerCase()
      const msg = (res.message || res.error || '').toString().toLowerCase()
      if (status.includes('pending') || msg.includes('pending') || msg.includes('approval') || msg.includes('waiting')) {
        showToast("Signup request sent. Wait for company admin approval before logging in.", "info")
        // Redirect to login and show a small banner indicating pending approval
        router.push({ path: '/login', query: { pending: '1' } })
        return
      }
    }

    if (res.token) {
      setToken(res.token)
      showToast("Sign up successful", "success")
      router.push("/items")
    } else {
      const status = (res.status || '').toString().toLowerCase()
      const msg = (res.message || res.error || '').toString().toLowerCase()

      const hasUser = !!res.user

      if (status.includes('approved') || msg.includes('approved') || msg.includes('user created') || msg.includes('company') || (hasUser && companyChoice.value === 'new')) {
        showToast("Sign up successful! Please login.", "success")
        router.push("/login")
      } else if (res.error) {
        showToast(res.error, "error")
      } else {
        console.debug('Unexpected signup response body:', res)
        showToast("Unexpected signup response", "error")
      }
    }
  } catch (err) {
    showToast("Sign up error", "error")
  }
}
</script>

<style scoped>
.signupFormdiv {
  width: auto;
  margin: 100px auto;
  padding: 20px;
  border: 1px solid var(--border-color);
  border-radius: 10px;
  background: var(--primary-bg);
}
.signupTitle {
  text-align: center;
  margin-bottom: 20px;
}
.signupForm {
  display: flex;
  flex-direction: column;
}
.signupName, .signUpemail, .signupPassword, .signupCompany {
  width: 93%;
  padding: 10px;
  margin-bottom: 10px;
  border: 1px solid var(--border-color);
  border-radius: 5px;
}

.signupCompany{
  background: var(--primary-bg) ;
  color: var(--primary-text);
}
.signupBtn {
  width: 100%;
  padding: 10px;
  background: none;
  color: var(--primary-text);
  border: 1px solid var(--primary-accent);
  border-radius: 5px;
  cursor: pointer;
}
.signupBtn:hover {
  background-color: var(--primary-accent);
}
.companyOption {
  display: flex;
  gap: 10px;
  margin-bottom: 10px;
}
</style>