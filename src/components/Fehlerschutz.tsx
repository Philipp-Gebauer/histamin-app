import { Component, type ReactNode } from 'react';
import { Knopf } from './ui';

/** Fängt Fehler beim Anzeigen ab, damit nie eine weiße Seite stehen bleibt. */
export class Fehlerschutz extends Component<{ children: ReactNode }, { fehler?: string }> {
  state: { fehler?: string } = {};

  static getDerivedStateFromError(e: unknown) {
    return { fehler: e instanceof Error ? e.message : String(e) };
  }

  render() {
    if (this.state.fehler === undefined) return this.props.children;
    return (
      <div className="space-y-3 p-6" role="alert">
        <h1 className="text-lg font-semibold">Da ist etwas schiefgegangen</h1>
        <p className="text-sm text-stone-700">
          Diese Seite konnte nicht angezeigt werden. Deine Daten sind davon nicht betroffen. Lade die App neu; passiert es
          wieder, schick Philipp ein Bildschirmfoto hiervon.
        </p>
        <Knopf
          onClick={() => {
            window.location.hash = '#/rezepte';
            window.location.reload();
          }}
        >
          App neu laden
        </Knopf>
        <p className="break-words text-xs text-stone-500">{this.state.fehler}</p>
      </div>
    );
  }
}
