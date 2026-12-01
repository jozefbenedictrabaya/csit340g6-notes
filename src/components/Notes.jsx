import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import NoteCard from './NoteCard.jsx'

const API_URL = import.meta.env.VITE_API_URL

function Notes() {
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formData, setFormData] = useState(() => {
    const saved = localStorage.getItem('draft')
    return saved ? JSON.parse(saved) : { title: '', body: '' }
  })
  const [searchText, setSearchText] = useState('')
  const titleRef = useRef(null)
  const visibleNotes = useMemo(
    () =>
      notes.filter((note) =>
        note.title.toLowerCase().includes(searchText.toLowerCase()),
      ),
    [notes, searchText],
  )

  const handleDelete = useCallback(async (id) => {
    try {
      const res = await fetch(API_URL + '/notes/' + id, {
        method: 'DELETE',
      })
      if (!res.ok) {
        throw new Error('The server answered ' + res.status)
      }

      setNotes((currentNotes) => currentNotes.filter((note) => note.id !== id))
      setError('')
    } catch (error) {
      setError(error instanceof Error ? error.message : String(error))
    }
  }, [])

  useEffect(() => {
    let ignore = false

    async function loadNotes() {
      try {
        const res = await fetch(API_URL + '/notes')
        if (!res.ok) {
          throw new Error('The server answered ' + res.status)
        }
        const data = await res.json()
        if (!ignore) setNotes(data)
      } catch (error) {
        if (!ignore) {
          setError(error instanceof Error ? error.message : String(error))
        }
      }

      if (!ignore) setLoading(false)
    }

    loadNotes()

    return () => {
      ignore = true
    }
  }, [])

  useEffect(() => {
    const id = setTimeout(() => {
      localStorage.setItem('draft', JSON.stringify(formData))
    }, 1000)

    return () => clearTimeout(id)
  }, [formData])

  function handleChange(event) {
    const { name, value } = event.target
    setFormData((currentFormData) => ({
      ...currentFormData,
      [name]: value,
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const title = formData.title.trim()
    const body = formData.body.trim()

    if (!title || !body) {
      return
    }

    try {
      const res = await fetch(API_URL + '/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, body }),
      })
      if (!res.ok) {
        throw new Error('The server answered ' + res.status)
      }

      const newNote = await res.json()
      setNotes((currentNotes) => [...currentNotes, newNote])
      setFormData({ title: '', body: '' })
      setError('')
      titleRef.current.focus()
    } catch (error) {
      setError(error instanceof Error ? error.message : String(error))
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-[420px_1fr]">
      <aside className="sticky top-0 flex h-screen flex-col gap-5 bg-white px-8 py-9 shadow-[0_2px_4px_0_rgba(0,0,0,0.2),0_25px_50px_0_rgba(0,0,0,0.1)]">
        <h1 className="text-[72px] leading-none font-extralight text-[#b83f45]">
          notes
        </h1>

        <div>
          <p className="mb-2 text-[13px] font-normal tracking-wide text-[#949494]">SEARCH</p>
          <input
            placeholder="Search by title"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            className="h-[52px] w-full border border-[#e6e6e6] px-4 text-lg outline-none placeholder:text-black/40 placeholder:italic focus:border-[#cf7d7d]"
          />
        </div>

        <form className="grid gap-3" onSubmit={handleSubmit}>
          <p className="text-[13px] font-normal tracking-wide text-[#949494]">NEW NOTE</p>
          <input
            ref={titleRef}
            name="title"
            placeholder="Title"
            value={formData.title}
            onChange={handleChange}
            className="h-[52px] w-full border border-[#e6e6e6] px-4 text-lg outline-none placeholder:text-black/40 placeholder:italic focus:border-[#cf7d7d]"
          />
          <textarea
            name="body"
            placeholder="Write your note"
            value={formData.body}
            onChange={handleChange}
            className="h-[120px] w-full resize-none py-3 border border-[#e6e6e6] px-4 text-lg outline-none placeholder:text-black/40 placeholder:italic focus:border-[#cf7d7d]"
          />
          <button
            type="submit"
            className="h-[50px] cursor-pointer bg-[#b83f45] text-[17px] font-normal text-white hover:bg-[#a33439]"
          >
            Add note
          </button>
        </form>
      </aside>

      <section className="px-12 py-11">
        <h2 className="mb-6 text-3xl">All notes</h2>

        <ul className="grid grid-cols-3 items-start gap-5">
          {visibleNotes.map((note) => (
            <li
              key={note.id}
              className="relative min-h-32 bg-white px-6 py-5 shadow-[0_2px_4px_0_rgba(0,0,0,0.2),0_25px_50px_0_rgba(0,0,0,0.1)]"
            >
              <NoteCard
                id={note.id}
                title={note.title}
                body={note.body}
                onDelete={handleDelete}
              />
            </li>
          ))}
        </ul>
        {loading && <p className="text-lg text-[#949494]">Loading notes...</p>}
        {error && <p className="text-lg text-[#b83f45]">{error}</p>}
        {!loading && !error && visibleNotes.length === 0 && (
          <p className="text-lg text-[#949494]">No notes found</p>
        )}
      </section>
    </div>
  )
}

export default Notes