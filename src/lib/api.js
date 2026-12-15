async function req(path, opts = {}) {
  const r = await fetch(path, {
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    ...opts,
  })
  let data = null
  try { data = await r.json() } catch {}
  if (!r.ok) {
    const e = new Error((data && data.error) || 'http_' + r.status)
    e.status = r.status
    throw e
  }
  return data
}

export const getMe = () => req('/api/me')
export const createStore = (name, pin, ts) =>
  req('/api/store', { method: 'POST', body: JSON.stringify({ name, pin, ts }) })
export const updateStore = (fields) =>
  req('/api/store', { method: 'PATCH', body: JSON.stringify(fields) })
export const deleteStore = (pin, confirm_name) =>
  req('/api/delete-store', { method: 'POST', body: JSON.stringify({ pin, confirm_name }) })
export const setPin = (body) =>
  req('/api/pin', { method: 'POST', body: JSON.stringify(body) })
export const createRecovery = (pin) =>
  req('/api/recovery', { method: 'POST', body: JSON.stringify({ pin }) })
export const logout = () => req('/api/auth/logout', { method: 'POST' })
export const loginWithGoogle = () => { window.location.href = '/api/auth/google' }

export const getProducts = () => req('/api/products').then((d) => d.products)
export const addProduct = (p) =>
  req('/api/products', { method: 'POST', body: JSON.stringify(p) }).then((d) => d.product)
export const deleteProduct = (id) =>
  req('/api/products?id=' + encodeURIComponent(id), { method: 'DELETE' })
export const updateProduct = (id, fields) =>
  req('/api/products?id=' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify(fields) })
export const addCategory = (name) =>
  req('/api/categories', { method: 'POST', body: JSON.stringify({ name }) })
export const renameCategory = (from, to) =>
  req('/api/categories', { method: 'PATCH', body: JSON.stringify({ from, to }) })
export const deleteCategory = (name) =>
  req('/api/categories?name=' + encodeURIComponent(name), { method: 'DELETE' })
export const reorderCategories = (order) =>
  req('/api/categories', { method: 'PUT', body: JSON.stringify({ order }) })
export const moveProduct = (id, dir, withId) =>
  req('/api/product-order', { method: 'POST', body: JSON.stringify({ id, dir, with: withId }) })

export const postSale = (sale) => req('/api/sales', { method: 'POST', body: JSON.stringify(sale) })
export const getSummary = () => req('/api/summary')
export const getMonthly = () => req('/api/monthly').then((d) => d.months)
export const voidSale = (id, created_at, pin) =>
  req('/api/void-sale', { method: 'POST', body: JSON.stringify({ id, created_at, pin }) })