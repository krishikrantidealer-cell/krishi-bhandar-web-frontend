import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { User, MapPin, Package, LogOut, Plus, Trash2, Pencil, CheckCircle2, AlertCircle } from 'lucide-react'
import { customerApi } from '../lib/customerApi'
import { getCustomerFromResponse, getOrdersFromResponse } from '../lib/customerAdapters'
import { getCustomerSession, clearCustomerSession, updateCustomerSession } from '../lib/customerSession'
import { formatPrice } from '../features/products/formatPrice'

const blankAddress = {
  firstName: '',
  lastName: '',
  address1: '',
  address2: '',
  villageArea: '',
  city: '',
  state: '',
  pincode: '',
  country: 'IN',
  phone: '',
  isDefault: false,
}

const profileForm = (customer) => ({
  firstName: customer?.firstName || '',
  lastName: customer?.lastName || '',
  email: customer?.email || '',
  preferredLanguage: customer?.preferredLanguage || 'en',
})

export default function CustomerAccountPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const returnTo = location.state?.from
  const session = getCustomerSession()
  const sessionId = String(session?.customer?._id || session?.customer?.id || '')
  const signedIn = Boolean(session?.token)
  const [customer, setCustomer] = useState(null)
  const [orders, setOrders] = useState([])
  const [ordersPage, setOrdersPage] = useState(1)
  const [ordersPages, setOrdersPages] = useState(1)
  const [ordersTotal, setOrdersTotal] = useState(0)
  const [form, setForm] = useState(() => profileForm(null))
  const [address, setAddress] = useState(blankAddress)
  const [editingAddressId, setEditingAddressId] = useState('')
  const [loading, setLoading] = useState(Boolean(session?.token))
  const [saving, setSaving] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [profileRetry, setProfileRetry] = useState(0)
  const [ordersError, setOrdersError] = useState('')
  const [confirmation, setConfirmation] = useState(null)
  const confirmationRef = useRef(null)

  function returnToPendingCheckoutIfReady(nextCustomer) {
    if (nextCustomer?.isProfileComplete !== true || returnTo?.pathname !== '/checkout') return
    navigate({ pathname: returnTo.pathname, search: returnTo.search || '' }, { state: returnTo.state, replace: true })
  }

  useEffect(() => {
    const dialog = confirmationRef.current
    if (confirmation && dialog && !dialog.open) dialog.showModal()
    if (!confirmation && dialog?.open) dialog.close()
  }, [confirmation])

  const commitCustomer = useCallback((next) => {
    const current = getCustomerSession()
    const currentId = String(current?.customer?._id || current?.customer?.id || '')
    const nextId = String(next?._id || next?.id || '')
    if (!current?.token || !nextId || (currentId && currentId !== nextId)) return false
    setCustomer(next)
    updateCustomerSession({ customer: next })
    return true
  }, [])

  useEffect(() => {
    if (!signedIn) {
      setLoading(false)
      return
    }
    let active = true
    setLoading(true)
    setError('')
    const request = sessionId ? customerApi.getCustomer(sessionId) : customerApi.getCurrentCustomer()
    request.then((response) => {
      if (!active) return
      const next = getCustomerFromResponse(response)
      if (!commitCustomer(next)) throw new Error('Could not load the signed-in customer profile.')
      setForm(profileForm(next))
    }).catch((requestError) => {
      if (active) setError(requestError.message || 'Could not load your customer account.')
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [signedIn, sessionId, profileRetry, commitCustomer])

  const orderIdentifier = customer?.email || customer?.phone
  useEffect(() => {
    if (!signedIn || !orderIdentifier) return
    let active = true
    setOrders([])
    setOrdersError('')
    customerApi.getCustomerOrders(orderIdentifier, { page: ordersPage, limit: 10 }).then((response) => {
      if (!active) return
      setOrders(getOrdersFromResponse(response))
      const pages = Math.max(1, Number(response?.pages) || 1)
      setOrdersPages(pages)
      if (ordersPage > pages) setOrdersPage(pages)
      setOrdersTotal(Math.max(0, Number(response?.total ?? response?.count) || 0))
    }).catch((requestError) => {
      if (active) setOrdersError(requestError.message || 'Could not load recent orders.')
    })
    return () => { active = false }
  }, [signedIn, orderIdentifier, ordersPage])

  async function handleSignOut(allDevices = false) {
    setSigningOut(true)
    let logoutNotice = ''
    try {
      if (allDevices) await customerApi.logoutAll()
      else await customerApi.logout()
    } catch {
      logoutNotice = allDevices
        ? 'You were signed out in this tab. The server could not confirm sign-out on all devices.'
        : 'You were signed out on this device, but the server could not confirm session revocation.'
    } finally {
      clearCustomerSession()
      navigate('/login', { state: { notice: logoutNotice } })
      setSigningOut(false)
    }
  }

  if (!session?.token) {
    return (
      <main className="section-shell py-16">
        <div className="mx-auto max-w-md rounded-2xl border border-[#e7e9df] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#eef1e8] text-[var(--color-brand-ink)]">
            <User size={28} />
          </div>
          <h1 className="text-[length:var(--type-title-lg)] leading-[var(--type-title-lg-lh)] font-bold text-[var(--color-brand-ink)]">Customer Account</h1>
          <p className="my-4 text-sm text-[#4b5c56]">
            Sign in to view your profile, manage saved delivery addresses, and track your agricultural orders.
          </p>
          <Link
            className="customer-account-sign-in inline-flex items-center justify-center rounded-xl bg-[var(--color-brand-ink)] px-6 py-2.5 font-semibold transition-colors hover:bg-[#2b533d]"
            to="/login"
          >
            Go to customer sign in
          </Link>
        </div>
      </main>
    )
  }

  async function saveProfile(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    const firstName = form.firstName.trim()
    const lastName = form.lastName.trim()
    const email = form.email.trim()
    if (!firstName || !lastName) {
      setError('Enter both your first and last name.')
      return
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid email address or leave the field blank.')
      return
    }
    setSaving(true)
    try {
      const response = await customerApi.updateCustomer(customer?._id || customer?.id, {
        firstName,
        lastName,
        email,
        preferredLanguage: form.preferredLanguage,
      })
      const next = getCustomerFromResponse(response)
      if (!commitCustomer(next)) throw new Error('Could not synchronize your saved profile.')
      setForm(profileForm(next))
      setNotice('Profile details saved successfully.')
      returnToPendingCheckoutIfReady(next)
    } catch (requestError) {
      setError(requestError.message || 'Could not update your profile.')
    } finally {
      setSaving(false)
    }
  }

  async function addAddress(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')

    const contactPhone = address.phone.trim() || String(customer?.phone || '').trim()
    if (!address.firstName.trim() || !address.address1.trim() || !address.city.trim() || !address.state.trim() || !/^\d{6}$/.test(address.pincode.trim())) {
      setError('Please complete all required address fields and provide a valid 6-digit PIN code.')
      setSaving(false)
      return
    }
    if (!/^(?:91)?[6-9]\d{9}$/.test(contactPhone.replace(/\D/g, ''))) {
      setError('Enter a valid 10-digit Indian mobile number, optionally prefixed with +91.')
      setSaving(false)
      return
    }

    try {
      const payload = {
        firstName: address.firstName.trim(),
        lastName: address.lastName.trim(),
        addressLine1: address.address1.trim(),
        addressLine2: address.address2 ? address.address2.trim() : '',
        villageArea: address.villageArea.trim(),
        city: address.city.trim(),
        state: address.state.trim(),
        pincode: address.pincode.trim(),
        country: address.country === 'India' ? 'IN' : address.country,
        phoneNumber: contactPhone,
        isDefault: Boolean(address.isDefault),
      }
      const response = editingAddressId
        ? await customerApi.updateAddress(customer?._id || customer?.id, editingAddressId, payload)
        : await customerApi.addAddress(customer?._id || customer?.id, payload)
      const next = getCustomerFromResponse(response)
      if (!commitCustomer(next)) throw new Error('Could not synchronize the saved address. Reload your profile before trying again.')
      setAddress(blankAddress)
      setEditingAddressId('')
      setNotice(editingAddressId ? 'Address updated successfully.' : 'New address saved to your address book.')
      returnToPendingCheckoutIfReady(next)
    } catch (requestError) {
      setError(requestError.message || 'Could not save this address.')
    } finally {
      setSaving(false)
    }
  }

  function editAddress(item) {
    setEditingAddressId(item._id || item.id)
    setAddress({
      firstName: item.firstName || '',
      lastName: item.lastName || '',
      address1: item.address1 || item.street || '',
      address2: item.address2 || '',
      villageArea: item.villageArea || '',
      city: item.city || '',
      state: item.state || '',
      pincode: item.pincode || '',
      country: item.country || 'IN',
      phone: item.phone || '',
      isDefault: Boolean(item.isDefault),
    })
    setError('')
    setNotice('')
  }

  async function makeDefaultAddress(addressId) {
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const response = await customerApi.updateAddress(customer?._id || customer?.id, addressId, { isDefault: true })
      const next = getCustomerFromResponse(response)
      if (!commitCustomer(next)) throw new Error('Could not synchronize the default address. Reload your profile before trying again.')
      setNotice('Default delivery address updated.')
      returnToPendingCheckoutIfReady(next)
    } catch (requestError) {
      setError(requestError.message || 'Could not change the default address.')
    } finally {
      setSaving(false)
    }
  }

  async function deleteAddress(addressId) {
    const removingDefault = customer?.addresses?.some((item) => (item._id || item.id) === addressId && item.isDefault)
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const response = await customerApi.deleteAddress(customer?._id || customer?.id, addressId)
      const next = getCustomerFromResponse(response)
      if (!commitCustomer(next)) throw new Error('Could not synchronize the address book. Reload your profile before trying again.')
      if (editingAddressId === addressId) {
        setEditingAddressId('')
        setAddress(blankAddress)
      }
      setNotice(removingDefault
        ? (next?.addresses?.length ? 'Address removed. Another saved address is now the default.' : 'Address removed. No default delivery address remains.')
        : 'Address removed from address book.')
    } catch (requestError) {
      setError(requestError.message || 'Could not remove this address.')
    } finally {
      setSaving(false)
    }
  }

  const addresses = Array.isArray(customer?.addresses) ? customer.addresses : []

  return (
    <main className="section-shell py-8 sm:py-12">
      <div className="mx-auto max-w-5xl">
        {/* Header with greeting and sign out */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#e7e9df] pb-5">
          <div>
            <h1 className="text-[length:var(--type-section)] leading-[var(--type-section-lh)] tracking-[var(--type-section-ls)] font-bold text-[var(--color-brand-ink)]">
              Welcome, {customer?.firstName || customer?.name || 'Farmer'}
            </h1>
            <p className="text-sm text-[#4b5c56]">
              Manage your personal information, address book, and recent orders.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleSignOut()}
            disabled={signingOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#d6dacb] bg-white px-3.5 py-2 text-xs font-semibold text-[#546857] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
          >
            <LogOut size={15} />
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
          <button type="button" disabled={signingOut}
            onClick={() => setConfirmation({ type: 'logout-all' })}
            className="rounded-lg border border-[#d6dacb] bg-white px-3.5 py-2 text-xs font-semibold text-[#546857]">
            Sign out on all devices
          </button>
        </div>

        {loading && (
          <div className="mb-6 flex items-center gap-2 rounded-xl bg-white p-4 text-sm text-[#4b5c56] shadow-sm" role="status">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--color-brand-ink)] border-t-transparent" />
            Loading customer details…
          </div>
        )}
        {!loading && !customer && error && <button type="button" className="mb-4 underline" onClick={() => setProfileRetry((value) => value + 1)}>Retry profile</button>}
        {ordersError && <p className="mb-4 text-sm text-red-700" role="alert">{ordersError}</p>}

        {error && (
          <div className="mb-6 flex items-center gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700 border border-red-200" role="alert">
            <AlertCircle size={18} className="flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="mb-6 flex items-center gap-2 rounded-xl bg-green-50 p-4 text-sm text-green-800 border border-green-200" role="status">
            <CheckCircle2 size={18} className="flex-shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {customer && customer.isProfileComplete !== true && (
          <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="status">
            <p className="font-semibold">Complete your profile before placing an order.</p>
            <p className="mt-1">Save your first and last name, then add a complete default delivery address with city, state, and a 6-digit PIN code.</p>
          </div>
        )}

        {customer && (
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Profile Section */}
            <section className="rounded-2xl border border-[#e7e9df] bg-white p-5 sm:p-7 shadow-sm">
              <div className="mb-5 flex items-center gap-2 border-b border-[#f1f3ed] pb-3">
                <User size={20} className="text-[var(--color-brand-ink)]" />
                <h2 className="text-[length:var(--type-title-lg)] leading-[var(--type-title-lg-lh)] font-bold text-[var(--color-brand-ink)]">Personal Information</h2>
              </div>
              <form className="grid gap-4" onSubmit={saveProfile}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="grid gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#546857]">
                    First name
                    <input
                      className="rounded-xl border border-[#d6dacb] bg-[#fafbf9] px-3.5 py-2.5 text-sm font-normal text-[var(--color-brand-ink)] focus:border-[var(--color-brand-ink)] focus:bg-white focus:outline-none"
                      type="text"
                      required
                      maxLength={80}
                      value={form.firstName}
                      onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                    />
                  </label>
                  <label className="grid gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#546857]">
                    Last name
                    <input
                      className="rounded-xl border border-[#d6dacb] bg-[#fafbf9] px-3.5 py-2.5 text-sm font-normal text-[var(--color-brand-ink)] focus:border-[var(--color-brand-ink)] focus:bg-white focus:outline-none"
                      type="text"
                      required
                      maxLength={80}
                      value={form.lastName}
                      onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                    />
                  </label>
                </div>
                <label className="grid gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#546857]">
                  Email address
                  <input
                    className="rounded-xl border border-[#d6dacb] bg-[#fafbf9] px-3.5 py-2.5 text-sm font-normal text-[var(--color-brand-ink)] focus:border-[var(--color-brand-ink)] focus:bg-white focus:outline-none"
                    type="email"
                    maxLength={254}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </label>
                <label className="grid gap-1.5 text-sm text-[#546857]">
                  Preferred language
                  <select className="rounded-xl border border-[#d6dacb] bg-[#fafbf9] p-2.5" value={form.preferredLanguage}
                    onChange={(event) => setForm({ ...form, preferredLanguage: event.target.value })}>
                    <option value="en">English</option><option value="hi">हिन्दी</option>
                  </select>
                </label>
                {customer.email && <p className="text-xs text-[#546857]">Email {customer.isEmailVerified ? 'verified' : 'not verified'}</p>}
                <div className="rounded-xl bg-[#f7f8f4] p-3 text-xs text-[#546857]">
                  <span className="font-semibold uppercase tracking-wider text-[var(--color-brand-ink)]">Registered Mobile:</span>{' '}
                  <span className="font-medium text-[var(--color-brand-ink)]">{customer.phone || '—'}</span>{customer.phone && (customer.isPhoneVerified ? ' · Verified' : ' · Not verified')}
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="mt-1 inline-flex items-center justify-center rounded-xl bg-[var(--color-brand-ink)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2b533d] disabled:opacity-50"
                >
                  {saving ? 'Saving changes…' : 'Save profile'}
                </button>
              </form>
            </section>

            {/* Saved Addresses Section */}
            <section className="rounded-2xl border border-[#e7e9df] bg-white p-5 sm:p-7 shadow-sm">
              <div className="mb-5 flex items-center justify-between border-b border-[#f1f3ed] pb-3">
                <div className="flex items-center gap-2">
                  <MapPin size={20} className="text-[var(--color-brand-ink)]" />
                  <h2 className="text-[length:var(--type-title-lg)] leading-[var(--type-title-lg-lh)] font-bold text-[var(--color-brand-ink)]">Saved Addresses</h2>
                </div>
                <span className="rounded-full bg-[#eef1e8] px-2.5 py-0.5 text-xs font-bold text-[var(--color-brand-ink)]">
                  {addresses.length}
                </span>
              </div>

              {addresses.length > 0 ? (
                <div className="mb-5 grid gap-3 max-h-56 overflow-y-auto pr-1">
                  {addresses.map((item) => (
                    <div
                      key={item._id || item.id || item.address1}
                      className="flex items-start justify-between gap-3 rounded-xl border border-[#e8ece3] bg-[#fafbf9] p-3.5 text-sm"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-[var(--color-brand-ink)]">
                          {item.name || 'Delivery address'}
                          {item.isDefault && (
                            <span className="ml-2 rounded bg-[var(--color-brand-ink)] px-1.5 py-0.5 text-[10px] font-bold text-white uppercase">
                              Default
                            </span>
                          )}
                        </p>
                        <p className="mt-1 text-xs text-[#546857]">
                          {[item.address1, item.address2, item.villageArea, item.city, item.state, item.pincode]
                            .filter(Boolean)
                            .join(', ')}
                        </p>
                        {item.phone && <p className="mt-0.5 text-xs text-[#546857]">Phone: {item.phone}</p>}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {!item.isDefault && (
                          <button
                            type="button"
                            disabled={saving}
                            className="text-[11px] font-semibold text-[var(--color-brand-ink)] underline underline-offset-2 disabled:opacity-50"
                            onClick={() => makeDefaultAddress(item._id || item.id)}
                          >Set as default</button>
                        )}
                        <button
                          type="button"
                          disabled={saving}
                          className="p-1 text-[var(--color-brand-ink)] transition-colors hover:text-[#42664d]"
                          title="Edit address"
                          aria-label={`Edit ${item.name || 'delivery'} address`}
                          onClick={() => editAddress(item)}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          className="p-1 text-red-600 transition-colors hover:text-red-800"
                          title="Remove address"
                          aria-label={`Remove ${item.name || 'delivery'} address`}
                          onClick={() => setConfirmation({ type: 'delete-address', id: item._id || item.id, name: item.name })}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mb-4 text-xs text-[#4b5c56]">No saved delivery addresses found.</p>
              )}

              {/* Add / Edit Address Form */}
              <form onSubmit={addAddress} className="border-t border-[#f1f3ed] pt-4">
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[var(--color-brand-ink)]">
                  {editingAddressId ? 'Edit Delivery Address' : 'Add New Delivery Address'}
                </h3>
                <div className="grid gap-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      aria-label="Recipient first name"
                      placeholder="Recipient first name *"
                      required
                      autoComplete="shipping given-name"
                      maxLength={80}
                      className="rounded-xl border border-[#d6dacb] bg-[#fafbf9] px-3.5 py-2 text-xs font-normal text-[var(--color-brand-ink)] focus:border-[var(--color-brand-ink)] focus:bg-white focus:outline-none"
                      value={address.firstName}
                      onChange={(e) => setAddress({ ...address, firstName: e.target.value })}
                    />
                    <input
                      aria-label="Recipient last name"
                      placeholder="Recipient last name (optional)"
                      autoComplete="shipping family-name"
                      maxLength={80}
                      className="rounded-xl border border-[#d6dacb] bg-[#fafbf9] px-3.5 py-2 text-xs"
                      value={address.lastName}
                      onChange={(e) => setAddress({ ...address, lastName: e.target.value })}
                    />
                    <input
                      aria-label="Delivery Phone"
                      placeholder="Contact phone"
                      type="tel"
                      inputMode="tel"
                      maxLength={16}
                      className="rounded-xl border border-[#d6dacb] bg-[#fafbf9] px-3.5 py-2 text-xs font-normal text-[var(--color-brand-ink)] focus:border-[var(--color-brand-ink)] focus:bg-white focus:outline-none"
                      value={address.phone}
                      onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                    />
                  </div>
                  <input
                    aria-label="Village or area"
                    placeholder="Village or area (optional)"
                    maxLength={120}
                    className="rounded-xl border border-[#d6dacb] bg-[#fafbf9] px-3.5 py-2 text-xs"
                    value={address.villageArea}
                    onChange={(e) => setAddress({ ...address, villageArea: e.target.value })}
                  />
                  <input
                    aria-label="Street Address / Village"
                    required
                    maxLength={255}
                    placeholder="Address Line 1 (Street / Village / Area)*"
                    className="rounded-xl border border-[#d6dacb] bg-[#fafbf9] px-3.5 py-2 text-xs font-normal text-[var(--color-brand-ink)] focus:border-[var(--color-brand-ink)] focus:bg-white focus:outline-none"
                    value={address.address1}
                    onChange={(e) => setAddress({ ...address, address1: e.target.value })}
                  />
                  <input
                    aria-label="Landmark / Tehsil"
                    maxLength={255}
                    placeholder="Address Line 2 (Landmark / Tehsil)"
                    className="rounded-xl border border-[#d6dacb] bg-[#fafbf9] px-3.5 py-2 text-xs font-normal text-[var(--color-brand-ink)] focus:border-[var(--color-brand-ink)] focus:bg-white focus:outline-none"
                    value={address.address2}
                    onChange={(e) => setAddress({ ...address, address2: e.target.value })}
                  />
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <input
                      aria-label="City"
                      required
                      maxLength={120}
                      placeholder="City*"
                      className="rounded-xl border border-[#d6dacb] bg-[#fafbf9] px-3.5 py-2 text-xs font-normal text-[var(--color-brand-ink)] focus:border-[var(--color-brand-ink)] focus:bg-white focus:outline-none"
                      value={address.city}
                      onChange={(e) => setAddress({ ...address, city: e.target.value })}
                    />
                    <input
                      aria-label="State"
                      required
                      maxLength={120}
                      placeholder="State*"
                      className="rounded-xl border border-[#d6dacb] bg-[#fafbf9] px-3.5 py-2 text-xs font-normal text-[var(--color-brand-ink)] focus:border-[var(--color-brand-ink)] focus:bg-white focus:outline-none"
                      value={address.state}
                      onChange={(e) => setAddress({ ...address, state: e.target.value })}
                    />
                    <input
                      aria-label="6-digit PIN code"
                      required
                      pattern="[0-9]{6}"
                      placeholder="PIN code*"
                      maxLength={6}
                      inputMode="numeric"
                      className="rounded-xl border border-[#d6dacb] bg-[#fafbf9] px-3.5 py-2 text-xs font-normal text-[var(--color-brand-ink)] focus:border-[var(--color-brand-ink)] focus:bg-white focus:outline-none"
                      value={address.pincode}
                      onChange={(e) => setAddress({ ...address, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                    />
                  </div>
                  <label className="grid gap-1 text-xs text-[#546857]">
                    Country code
                    <input required maxLength={2} pattern="[A-Za-z]{2}" className="rounded-xl border border-[#d6dacb] bg-[#fafbf9] p-2.5"
                      value={address.country} onChange={(event) => setAddress({ ...address, country: event.target.value.toUpperCase() })} />
                  </label>
                  <label className="flex items-center gap-2 text-xs text-[#546857]">
                    <input
                      type="checkbox"
                      checked={address.isDefault}
                      onChange={(e) => setAddress({ ...address, isDefault: e.target.checked })}
                      className="rounded border-[#d6dacb] text-[var(--color-brand-ink)]"
                    />
                    Set as default delivery address
                  </label>
                  <button
                    type="submit"
                    disabled={saving}
                    className="mt-1 inline-flex items-center justify-center gap-1 rounded-xl border border-[var(--color-brand-ink)] bg-transparent px-4 py-2 text-xs font-semibold text-[var(--color-brand-ink)] transition-colors hover:bg-[#eef1e8] disabled:opacity-50"
                  >
                    <Plus size={14} />
                    {editingAddressId ? 'Save address changes' : 'Add address'}
                  </button>
                  {editingAddressId && (
                    <button
                      type="button"
                      className="text-xs font-semibold text-[#546857] underline underline-offset-2"
                      onClick={() => { setEditingAddressId(''); setAddress(blankAddress) }}
                    >Cancel editing</button>
                  )}
                </div>
              </form>
            </section>
          </div>
        )}

        {/* Orders Section */}
        <section className="mt-8 rounded-2xl border border-[#e7e9df] bg-white p-5 sm:p-7 shadow-sm">
          <div className="mb-5 flex items-center justify-between border-b border-[#f1f3ed] pb-3">
            <div className="flex items-center gap-2">
              <Package size={20} className="text-[var(--color-brand-ink)]" />
              <h2 className="text-[length:var(--type-title-lg)] leading-[var(--type-title-lg-lh)] font-bold text-[var(--color-brand-ink)]">Your Orders</h2>
            </div>
            <span className="rounded-full bg-[#eef1e8] px-2.5 py-0.5 text-xs font-bold text-[var(--color-brand-ink)]">
              {ordersTotal}
            </span>
          </div>

          {orders.length > 0 ? (
            <div className="grid gap-3.5">
              {orders.map((order) => {
                const statusStr = String(order.status || 'Pending').toLowerCase()
                const isDelivered = statusStr === 'delivered'
                const isCancelled = statusStr === 'cancelled' || statusStr === 'canceled'

                return (
                  <article
                    key={order._id || order.name}
                    className="flex flex-col gap-3 rounded-xl border border-[#e8ece3] bg-[#fafbf9] p-4 transition-colors hover:border-[#ccd3c4] sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[var(--color-brand-ink)]">
                          {order.name || `Order #${String(order._id).slice(-8)}`}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-bold capitalize ${
                            isDelivered
                              ? 'bg-green-100 text-green-800'
                              : isCancelled
                                ? 'bg-red-100 text-red-800'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {order.status || 'Pending'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#4b5c56]">
                        Placed on {order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-6 sm:justify-end">
                      <div className="text-right">
                        <p className="text-xs text-[#4b5c56]">{isCancelled ? 'Original order total' : 'Order total'}</p>
                        <p className="font-bold text-[var(--color-brand-ink)]">
                          {formatPrice((isCancelled ? order.financialSummary?.originalOrderTotal ?? order.total : order.total) ?? 0)}
                        </p>
                        {isCancelled && <p className="text-xs text-[#4b5c56]">Amount due {formatPrice(0)}</p>}
                      </div>

                      <div className="flex items-center gap-3">
                        <Link
                          className="rounded-lg bg-white border border-[#d6dacb] px-3 py-1.5 text-xs font-semibold text-[var(--color-brand-ink)] transition-colors hover:bg-[#eef1e8]"
                          to={`/orders/${encodeURIComponent(order.orderNumber || order.name || order._id)}`}
                        >
                          Details
                        </Link>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          ) : (
            <p className="text-xs text-[#4b5c56]">
              {loading ? 'Fetching your past orders…' : 'You have not placed any orders yet.'}
            </p>
          )}
          {ordersPages > 1 && (
            <nav className="mt-5 flex items-center justify-between gap-3" aria-label="Order history pages">
              <button
                type="button"
                onClick={() => setOrdersPage((page) => Math.max(1, page - 1))}
                disabled={loading || ordersPage <= 1}
                className="rounded-lg border border-[#d6dacb] bg-white px-3 py-2 text-sm font-semibold text-[var(--color-brand-ink)] disabled:cursor-not-allowed disabled:opacity-50"
              >Previous</button>
              <span className="text-sm text-[#4b5c56]" aria-live="polite">Page {ordersPage} of {ordersPages}</span>
              <button
                type="button"
                onClick={() => setOrdersPage((page) => Math.min(ordersPages, page + 1))}
                disabled={loading || ordersPage >= ordersPages}
                className="rounded-lg border border-[#d6dacb] bg-white px-3 py-2 text-sm font-semibold text-[var(--color-brand-ink)] disabled:cursor-not-allowed disabled:opacity-50"
              >Next</button>
            </nav>
          )}
        </section>
      </div>
      <dialog ref={confirmationRef} aria-labelledby="account-confirmation-title" aria-describedby="account-confirmation-description"
        onClose={() => setConfirmation(null)}
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-[#e7e9df] bg-white p-5 text-[var(--color-brand-ink)] shadow-xl backdrop:bg-black/40 sm:p-6">
        <h2 id="account-confirmation-title" className="text-lg font-bold">
          {confirmation?.type === 'logout-all' ? 'Sign out on all devices?' : 'Remove delivery address?'}
        </h2>
        <p id="account-confirmation-description" className="mt-2 break-words text-sm text-[#546857]">
          {confirmation?.type === 'logout-all'
            ? 'You’ll need to sign in again on each device.'
            : `Remove ${confirmation?.name || 'this recipient'}’s address from your address book?`}
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" autoFocus className="rounded-lg border px-4 py-2 text-sm font-semibold"
            onClick={() => setConfirmation(null)}>Cancel</button>
          <button type="button" className="rounded-lg bg-red-800 px-4 py-2 text-sm font-semibold text-white"
            onClick={() => {
              const action = confirmation
              setConfirmation(null)
              if (action?.type === 'logout-all') handleSignOut(true)
              else if (action?.type === 'delete-address') deleteAddress(action.id)
            }}>{confirmation?.type === 'logout-all' ? 'Sign out everywhere' : 'Remove address'}</button>
        </div>
      </dialog>
    </main>
  )
}
