import { useId } from 'react'
import { Search } from 'lucide-react'

export default function SearchForm({
  value,
  onChange,
  onSubmit,
  onClick,
  onFocus,
  technicalSearch,
  iconSize = 17,
}) {
  const searchInputId = useId()

  return (
    <form className="header-search" role="search" onSubmit={onSubmit} onClick={onClick}>
      <Search className="search-leading-icon" size={iconSize} />
      <input
        id={searchInputId}
        name="q"
        style={{ outline: 'none', border: 'none', boxShadow: 'none' }}
        className="outline-none focus:outline-none focus:ring-0 focus:border-none"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={onFocus}
        aria-label="Search products"
        placeholder={technicalSearch ? 'Search by technical name' : 'Search products, categories or technical names'}
      />
      <button className="search-submit" type="submit" aria-label="Search"><Search size={18} /></button>
    </form>
  )
}
