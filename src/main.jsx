import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { customerApi } from './lib/customerApi'
import { clearCustomerSession, getCustomerSession, updateCustomerSession } from './lib/customerSession'
import './index.css'

const root = ReactDOM.createRoot(document.getElementById('root'))

async function start() {
  if (getCustomerSession()?.token) {
    root.render(<p role="status" className="p-6 text-center">Checking your session…</p>)
    try {
      const { customer } = await customerApi.getCurrentCustomer()
      if (customer) updateCustomerSession({ customer })
    } catch (error) {
      if ([401, 403, 404].includes(error.status)) {
        clearCustomerSession()
      } else {
        root.render(
          <main className="space-y-4 p-6 text-center">
            <p role="alert">We couldn’t verify your session. Please try again.</p>
            <button type="button" className="rounded-lg border px-4 py-2" onClick={start}>Retry</button>
          </main>,
        )
        return
      }
    }
  }
  root.render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
  )
}

start()
