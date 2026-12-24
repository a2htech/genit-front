// `--border` et `--accent` changent de valeur dans les boutons de Clerk, qui a les siens.
const BORDER = '2px solid var(--foreground)'

/** Clerk lit les couleurs de app/styles/main.css : la palette ne se change que là-bas. */
export const clerkAppearance = {
  variables: {
    colorPrimary: 'var(--primary)',
    colorPrimaryForeground: 'var(--primary-foreground)',
    colorBackground: 'var(--card)',
    colorForeground: 'var(--foreground)',
    colorMutedForeground: 'var(--muted-foreground)',
    colorInput: 'var(--card)',
    colorInputForeground: 'var(--foreground)',
    colorNeutral: 'var(--foreground)',
    colorBorder: 'var(--foreground)',
    colorDanger: 'var(--destructive)',
    colorSuccess: 'var(--success)',
    colorWarning: 'var(--warning)',
    colorRing: 'var(--ring)',
    fontFamily: '"Host Grotesk", sans-serif',
    fontFamilyButtons: '"Host Grotesk", sans-serif',
    borderRadius: '0px',
  },
  elements: {
    /** cl-button / cl-input portent des règles bordure/ombre définies après les descripteurs cl-form*,
     * elles gagnent la cascade à spécificité égale : !important nécessaire pour ces deux propriétés. */
    cardBox: {
      border: `${BORDER} !important`,
      boxShadow: 'none !important',
    },
    card: {
      border: 0,
      boxShadow: 'none',
    },
    formButtonPrimary: {
      border: `${BORDER} !important`,
      boxShadow: 'none !important',
      fontWeight: 600,
    },
    socialButtonsBlockButton: {
      border: `${BORDER} !important`,
      boxShadow: 'none !important',
    },
    formFieldInput: {
      border: `${BORDER} !important`,
    },
    formFieldErrorText: {
      color: 'var(--foreground)',
    },
    footerActionLink: {
      color: 'var(--primary)',
      fontWeight: 700,
    },
    dividerLine: {
      backgroundColor: 'var(--foreground)',
    },
    userButtonAvatarBox: {
      width: '2.5rem',
      height: '2.5rem',
      border: BORDER,
      borderRadius: 0,
    },
  },
}
