<script setup>
import { computed, onMounted, ref } from 'vue'
import { createTodo, deleteTodo, listTodos, updateTodo } from './api/todos'

const todos = ref([])
const newTitle = ref('')
const loading = ref(false)
const error = ref('')

const remaining = computed(() => todos.value.filter((todo) => !todo.completed).length)

async function load() {
  loading.value = true
  error.value = ''
  try {
    todos.value = await listTodos()
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

async function add() {
  const title = newTitle.value.trim()
  if (!title) {
    return
  }

  error.value = ''
  try {
    const todo = await createTodo(title)
    todos.value.push(todo)
    newTitle.value = ''
  } catch (e) {
    error.value = e.message
  }
}

async function toggle(todo) {
  const previous = todo.completed
  todo.completed = !previous

  try {
    await updateTodo(todo.id, { completed: todo.completed })
  } catch (e) {
    todo.completed = previous
    error.value = e.message
  }
}

async function remove(todo) {
  error.value = ''
  try {
    await deleteTodo(todo.id)
    todos.value = todos.value.filter((item) => item.id !== todo.id)
  } catch (e) {
    error.value = e.message
  }
}

onMounted(load)
</script>

<template>
  <main class="todo">
    <h1>Todo List</h1>

    <form class="add" @submit.prevent="add">
      <input v-model="newTitle" type="text" placeholder="Что нужно сделать?" />
      <button type="submit">Добавить</button>
    </form>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading" class="muted">Загрузка…</p>

    <ul v-else-if="todos.length" class="list">
      <li v-for="todo in todos" :key="todo.id" :class="{ done: todo.completed }">
        <label>
          <input type="checkbox" :checked="todo.completed" @change="toggle(todo)" />
          <span>{{ todo.title }}</span>
        </label>
        <button class="remove" type="button" aria-label="Удалить" @click="remove(todo)">×</button>
      </li>
    </ul>

    <p v-else-if="!loading" class="muted">Список пуст</p>

    <footer class="muted">Осталось: {{ remaining }}</footer>
  </main>
</template>

<style scoped>
.todo {
  max-width: 560px;
  margin: 2rem auto;
  text-align: left;
}

h1 {
  text-align: center;
}

.add {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.add input {
  flex: 1;
  padding: 0.6rem 0.8rem;
  border: 1px solid #444;
  border-radius: 8px;
  background: transparent;
  color: inherit;
}

.list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.list li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.6rem 0.8rem;
  border-bottom: 1px solid #333;
}

.list li label {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  cursor: pointer;
}

.done span {
  text-decoration: line-through;
  opacity: 0.6;
}

.remove {
  border: none;
  background: transparent;
  color: #e55353;
  font-size: 1.2rem;
  cursor: pointer;
}

.error {
  color: #e55353;
}

.muted {
  color: #999;
  text-align: center;
}
</style>
