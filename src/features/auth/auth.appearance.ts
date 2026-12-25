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
    fontFamily: '"Inter", sans-serif',
    fontFamilyButtons: '"Inter", sans-serif',
    borderRadius: '0px',
  },
  elements: {
    /** cl-button / cl-input portent des règles bordure/ombre définies après les descripteurs cl-form*,
     * elles gagnent la cascade à spécificité égale : !important nécessaire pour ces deux propriétés. */
    cardBox: {
      border: `${BORDER} !important`,
      boxShadow: '8px 8px 0 0 var(--shadow) !important',
    },
    card: {
      border: 0,
      boxShadow: 'none',
    },
    formButtonPrimary: {
      border: `${BORDER} !important`,
      boxShadow: '4px 4px 0 0 var(--shadow) !important',
      fontWeight: 700,
      transition: 'all 100ms',
      '&:hover': {
        transform: 'translate(2px, 2px)',
        boxShadow: '2px 2px 0 0 var(--shadow) !important',
      },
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
    /** Dans la colonne, le nom suit l'avatar ; sur petit écran, l'avatar suffit. */
    userButtonBox: {
      flexDirection: 'row-reverse',
      gap: '0.75rem',
    },
    userButtonAvatarBox: {
      width: '2.5rem',
      height: '2.5rem',
      border: BORDER,
      borderRadius: 0,
    },
    userButtonOuterIdentifier: {
      paddingLeft: 0,
      fontSize: '1rem',
      fontWeight: 600,
      textAlign: 'left',
      '@media (width < 64rem)': { display: 'none' },
    },
  },
}
