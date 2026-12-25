// Simboli e strutture del pannello LaTeX.
// Voce: [etichetta, codice, descrizione]. Nel codice "§" segna un punto da riempire:
// il primo riceve il testo selezionato, poi il cursore passa al successivo.

const matrice = tipo => `\\begin{${tipo}} § & § \\\\ § & § \\end{${tipo}}`;

export const LATEX_GROUPS = [
  {
    id: "strutture", label: "Strutture", wide: true,
    items: [
      ["a⁄b", "\\frac{§}{§}", "Frazione"],
      ["√x", "\\sqrt{§}", "Radice quadrata"],
      ["ⁿ√x", "\\sqrt[§]{§}", "Radice n-esima"],
      ["xⁿ", "^{§}", "Esponente"],
      ["xₙ", "_{§}", "Pedice"],
      ["Σ ᵇₐ", "\\sum_{§}^{§} ", "Sommatoria con estremi"],
      ["Π ᵇₐ", "\\prod_{§}^{§} ", "Produttoria con estremi"],
      ["∫ ᵇₐ", "\\int_{§}^{§} ", "Integrale definito"],
      ["lim", "\\lim_{§ \\to §} ", "Limite"],
      ["(n k)", "\\binom{§}{§}", "Coefficiente binomiale"],
      ["(x)", "\\left( § \\right)", "Parentesi tonde adattabili"],
      ["[x]", "\\left[ § \\right]", "Parentesi quadre adattabili"],
      ["{x}", "\\left\\{ § \\right\\}", "Parentesi graffe adattabili"],
      ["|x|", "\\left| § \\right|", "Valore assoluto"],
      ["‖x‖", "\\left\\| § \\right\\|", "Norma"],
      ["⌊x⌋", "\\lfloor § \\rfloor", "Parte intera inferiore"],
      ["⌈x⌉", "\\lceil § \\rceil", "Parte intera superiore"],
      ["⟨x⟩", "\\langle § \\rangle", "Parentesi angolari"],
      ["{ casi", "\\begin{cases} § & \\text{se } § \\\\ § & \\text{altrimenti} \\end{cases}", "Funzione a tratti"],
      ["(matrice)", matrice("pmatrix"), "Matrice con parentesi tonde"],
      ["[matrice]", matrice("bmatrix"), "Matrice con parentesi quadre"],
      ["|matrice|", matrice("vmatrix"), "Determinante"],
      ["allinea", "\\begin{aligned} § &= § \\\\ &= § \\end{aligned}", "Passaggi allineati"],
    ],
  },
  {
    id: "greche", label: "Greche",
    items: [
      ["α", "\\alpha"], ["β", "\\beta"], ["γ", "\\gamma"], ["δ", "\\delta"], ["ε", "\\varepsilon"],
      ["ϵ", "\\epsilon"], ["ζ", "\\zeta"], ["η", "\\eta"], ["θ", "\\theta"], ["ι", "\\iota"],
      ["κ", "\\kappa"], ["λ", "\\lambda"], ["μ", "\\mu"], ["ν", "\\nu"], ["ξ", "\\xi"],
      ["π", "\\pi"], ["ρ", "\\rho"], ["σ", "\\sigma"], ["τ", "\\tau"], ["φ", "\\varphi"],
      ["ϕ", "\\phi"], ["χ", "\\chi"], ["ψ", "\\psi"], ["ω", "\\omega"],
      ["Γ", "\\Gamma"], ["Δ", "\\Delta"], ["Θ", "\\Theta"], ["Λ", "\\Lambda"], ["Ξ", "\\Xi"],
      ["Π", "\\Pi"], ["Σ", "\\Sigma"], ["Φ", "\\Phi"], ["Ψ", "\\Psi"], ["Ω", "\\Omega"],
    ],
  },
  {
    id: "operatori", label: "Operatori",
    items: [
      ["±", "\\pm", "Più o meno"], ["∓", "\\mp", "Meno o più"], ["×", "\\times", "Per"], ["·", "\\cdot", "Prodotto"],
      ["÷", "\\div", "Diviso"], ["∗", "\\ast", "Asterisco"], ["⋆", "\\star", "Stella"], ["∘", "\\circ", "Composizione"],
      ["⊕", "\\oplus", "Somma diretta, XOR"], ["⊗", "\\otimes", "Prodotto tensoriale"], ["⊙", "\\odot", "Punto cerchiato"],
      ["∑", "\\sum", "Sommatoria"], ["∏", "\\prod", "Produttoria"], ["∞", "\\infty", "Infinito"],
      ["…", "\\ldots", "Puntini in basso"], ["⋯", "\\cdots", "Puntini centrati"], ["⋮", "\\vdots", "Puntini verticali"],
      ["log", "\\log", "Logaritmo"], ["log₂", "\\log_2", "Logaritmo in base 2"], ["ln", "\\ln", "Logaritmo naturale"],
      ["exp", "\\exp", "Esponenziale"], ["max", "\\max", "Massimo"], ["min", "\\min", "Minimo"],
      ["mod", "\\bmod", "Modulo"], ["(mod)", "\\pmod{§}", "Congruenza modulo"],
    ],
  },
  {
    id: "relazioni", label: "Relazioni",
    items: [
      ["≤", "\\leq", "Minore o uguale"], ["≥", "\\geq", "Maggiore o uguale"], ["<", "\\lt", "Minore"], [">", "\\gt", "Maggiore"],
      ["≠", "\\neq", "Diverso"], ["≈", "\\approx", "Circa uguale"], ["≡", "\\equiv", "Equivalente"], ["≅", "\\cong", "Congruente"],
      ["∼", "\\sim", "Simile, asintotico"], ["≃", "\\simeq", "Asintoticamente uguale"], ["∝", "\\propto", "Proporzionale"],
      ["≪", "\\ll", "Molto minore"], ["≫", "\\gg", "Molto maggiore"], ["≺", "\\prec", "Precede"], ["≻", "\\succ", "Segue"],
      ["∣", "\\mid", "Divide, tale che"], ["∤", "\\nmid", "Non divide"], ["⊥", "\\perp", "Perpendicolare"], ["∥", "\\parallel", "Parallelo"],
    ],
  },
  {
    id: "insiemi", label: "Insiemi e logica",
    items: [
      ["∈", "\\in", "Appartiene"], ["∉", "\\notin", "Non appartiene"], ["∋", "\\ni", "Contiene l'elemento"],
      ["⊂", "\\subset", "Sottoinsieme"], ["⊆", "\\subseteq", "Sottoinsieme o uguale"], ["⊄", "\\not\\subset", "Non sottoinsieme"],
      ["⊃", "\\supset", "Contiene"], ["⊇", "\\supseteq", "Contiene o uguale"],
      ["∪", "\\cup", "Unione"], ["∩", "\\cap", "Intersezione"], ["∖", "\\setminus", "Differenza"], ["∅", "\\varnothing", "Insieme vuoto"],
      ["{…}", "\\{ § \\}", "Insieme"], ["{x∣…}", "\\{ § \\mid § \\}", "Insieme per proprietà"],
      ["ℕ", "\\mathbb{N}", "Naturali"], ["ℤ", "\\mathbb{Z}", "Interi"], ["ℚ", "\\mathbb{Q}", "Razionali"],
      ["ℝ", "\\mathbb{R}", "Reali"], ["ℂ", "\\mathbb{C}", "Complessi"], ["𝒫", "\\mathcal{P}", "Insieme delle parti"],
      ["∀", "\\forall", "Per ogni"], ["∃", "\\exists", "Esiste"], ["∄", "\\nexists", "Non esiste"],
      ["∧", "\\land", "E"], ["∨", "\\lor", "O"], ["¬", "\\neg", "Non"], ["⊢", "\\vdash", "Dimostra"], ["⊨", "\\models", "Modella"],
      ["⊤", "\\top", "Vero"], ["⊥", "\\bot", "Falso"],
    ],
  },
  {
    id: "frecce", label: "Frecce",
    items: [
      ["→", "\\to", "Tende a, freccia"], ["←", "\\leftarrow", "Freccia a sinistra"], ["↔", "\\leftrightarrow", "Freccia doppia"],
      ["⟶", "\\longrightarrow", "Freccia lunga"], ["↦", "\\mapsto", "Associa"], ["⇝", "\\rightsquigarrow", "Freccia ondulata"],
      ["⇒", "\\Rightarrow", "Implica"], ["⇐", "\\Leftarrow", "Implicato da"], ["⇔", "\\Leftrightarrow", "Se e solo se"],
      ["↑", "\\uparrow", "Freccia in alto"], ["↓", "\\downarrow", "Freccia in basso"],
      ["→ᵃ", "\\xrightarrow{§}", "Freccia con testo sopra"],
    ],
  },
  {
    id: "analisi", label: "Analisi",
    items: [
      ["∫", "\\int", "Integrale"], ["∬", "\\iint", "Integrale doppio"], ["∭", "\\iiint", "Integrale triplo"], ["∮", "\\oint", "Integrale curvilineo"],
      ["dx", "\\,dx", "Differenziale"], ["∂", "\\partial", "Derivata parziale"], ["∇", "\\nabla", "Gradiente"],
      ["d⁄dx", "\\frac{d§}{d§}", "Derivata"], ["∂⁄∂x", "\\frac{\\partial §}{\\partial §}", "Derivata parziale come frazione"],
      ["lim", "\\lim", "Limite"], ["sup", "\\sup", "Estremo superiore"], ["inf", "\\inf", "Estremo inferiore"], ["det", "\\det", "Determinante"],
      ["sin", "\\sin", "Seno"], ["cos", "\\cos", "Coseno"], ["tan", "\\tan", "Tangente"],
      ["arcsin", "\\arcsin", "Arcoseno"], ["arccos", "\\arccos", "Arcocoseno"], ["arctan", "\\arctan", "Arcotangente"],
      ["sinh", "\\sinh", "Seno iperbolico"], ["cosh", "\\cosh", "Coseno iperbolico"],
    ],
  },
  {
    id: "testo", label: "Testo e accenti", wide: true,
    items: [
      ["testo", "\\text{§}", "Testo normale nella formula"], ["grassetto", "\\mathbf{§}", "Grassetto"], ["codice", "\\texttt{§}", "Carattere monospazio"],
      ["𝔹", "\\mathbb{§}", "Lettere a doppio tratto"], ["𝒞", "\\mathcal{§}", "Lettere calligrafiche"],
      ["x̄", "\\overline{§}", "Linea sopra"], ["x̲", "\\underline{§}", "Linea sotto"], ["x̂", "\\hat{§}", "Cappuccio"], ["x̃", "\\tilde{§}", "Tilde"],
      ["x⃗", "\\vec{§}", "Vettore"], ["ẋ", "\\dot{§}", "Punto sopra"], ["x′", "'", "Derivata prima"],
      ["⏞", "\\overbrace{§}^{§}", "Graffa sopra"], ["⏟", "\\underbrace{§}_{§}", "Graffa sotto"],
      ["grande", "\\displaystyle ", "Formato grande in riga"], ["spazio", "\\quad ", "Spazio largo"],
    ],
  },
];
