import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import { openPickersOnClick } from './datePicker.ts'

openPickersOnClick()
createApp(App).mount('#app')
