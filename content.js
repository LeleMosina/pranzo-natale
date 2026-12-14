/* =========================================================
   CONTENUTI DEL SITO — è l'unico file da modificare.
   ========================================================= */
window.CONTENUTI = {
  evento: {
    titolo: "Pranzo di Natale",
    data: "2026-12-25T12:30",          // anno-mese-giorno T ora:minuti (per il conto alla rovescia)
    ora: "12:30",
    luogo: "Villa Barontini",
    indirizzo: "",                      // es. "Via Roma 1, Firenze" → diventa un link a Google Maps
  },

  presenta: "Mattia · Giacomo · Michela\npresentano",   // prima scritta della sigla
  nota: "",
  locandina: "locandina.jpg",           // la foto del menù; "" per toglierla

  // tag = sottotitolo in corsivo (facoltativo); note = riga extra nella scheda del piatto (facoltativa)
  menu: [
    { portata: "Aperitivo", piatti: [
      { nome: "Gin Tonic", desc: "Il ciak perfetto per iniziare la serata.", note: "" },
      { nome: "Bow Crackers", desc: "I classici snack da set… irresistibili.", note: "" },
    ]},
    { portata: "Antipasti", piatti: [
      { nome: "Crostini Toscani di Mattia", desc: "La ricetta della tradizione, con il suo tocco in più.", note: "" },
      { nome: "Rotolo Salato di Giacomo", tag: "Director's Cut", desc: "Un rotolo che non finisce mai.", note: "" },
      { nome: "Sfogliatelle Salate di Michela", tag: "Limited Edition", desc: "Croccanti, sfiziose e fuori copione.", note: "" },
    ]},
    { portata: "Primi", piatti: [
      { nome: "Gnocchi di Cloud", desc: "I gnocchi generati… ma rigorosamente fatti a mano.", note: "" },
    ]},
    { portata: "Secondi", piatti: [
      { nome: "Roast Beef", tag: "Speciale Box Office", desc: "Tenero, spettacolare, da Oscar.", note: "" },
      { nome: "Pollo Ripieno di Michela", desc: "Ripieno di gusto… come le sue idee.", note: "" },
      { nome: "Arrosto di Mattia", desc: "Succoso, profumato e perfetto per le feste.", note: "" },
    ]},
    { portata: "Contorni", piatti: [
      { nome: "Patate Arrosto di Giacomo", tag: "Effetto Crunch", desc: "Dorate, croccanti, e sempre le più rubate.", note: "" },
      { nome: "Insalata Mista", desc: "La pausa fresca tra una scena e l'altra.", note: "" },
    ]},
    { portata: "Dolci", piatti: [
      { nome: "Pandoro delle Feste", desc: "Il finale più atteso dell'anno.", note: "" },
      { nome: "Spumante", tag: "Scena Finale", desc: "Per brindare al prossimo film.", note: "" },
      { nome: "Frutta Secca", tag: "Extra Credits", desc: "La classica, ma sempre utile.", note: "" },
    ]},
    { portata: "Bevande", piatti: [
      { nome: "Vino DOC di Giacomo", desc: "Una selezione di qualità, approvata dal nostro sommelier.", note: "" },
      { nome: "Birra di Mattia", desc: "La protagonista non ufficiale.", note: "" },
      { nome: "Gin Tonic di Michela", desc: "Il suo mix preferito, sempre vincente.", note: "" },
    ]},
  ],

  // Orari della giornata: lascia vuoto [] per non mostrare il capitolo "La giornata".
  // Esempio: { ora: "12:30", titolo: "Aperitivo", desc: "Gin tonic e auguri sotto l'albero." }
  programma: [],

  // Posti assegnati: lascia vuoto [] per non mostrare il capitolo "Il tuo posto".
  // Esempio: { nome: "Tavolo Stella", ospiti: ["Nonna Rosa", "Zio Marco"] }
  tavoli: [],

  auguri: {
    titolo: "Buon Natale",
    testo: "Grazie di far parte del nostro film. Che questo pranzo sia pieno di risate, buon cibo e persone care.",
    firma: "Con affetto, Mattia, Giacomo e Michela",
  },
};
