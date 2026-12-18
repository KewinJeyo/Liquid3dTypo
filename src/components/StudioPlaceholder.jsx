import './StudioPlaceholder.css'

export function StudioPlaceholder({ onBackHome }) {
  return (
    <main className="studio-view">
      <header className="studio-view__top">
        <a
          href="/"
          className="studio-view__brand"
          onClick={(e) => {
            e.preventDefault()
            onBackHome()
          }}
        >
          LIQUID TYPE
        </a>
        <button type="button" className="studio-view__back" onClick={onBackHome}>
          ← BACK TO HOME
        </button>
      </header>

      <section className="studio-view__center">
        <p className="studio-view__eyebrow">STUDIO WORKSPACE</p>
        <h1 className="studio-view__title">Interactive 3D Editor</h1>
        <p className="studio-view__desc">
          The live typography generator—custom text input, inflation controls, shaders, and
          export—will be built here next.
        </p>
      </section>
    </main>
  )
}
