import { KEYWORDS, OPERATORS, SYMBOLS, TOKEN_TYPES } from "./tokens.js";

/* ============================================================
   UTILITAIRE : normalisation (accents → sans accents, majuscules)
   ============================================================ */
function normalize(str) {
    return str
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "") // enlever accents
        .toUpperCase();
}

// 🔥 Normaliser chaque identifiant AVANT comparaison
function normalizeKeyword(id) {
    return normalize(id)
        .replace(/[^A-Z]/g, ""); // enlever tout sauf lettres
}


export class Lexer {
    constructor(input) {
        this.input = input;
        this.position = 0;
        this.currentChar = input[0] || null;
    }

    advance() {
        this.position++;
        this.currentChar =
            this.position < this.input.length ? this.input[this.position] : null;
    }

    peek() {
        const nextPos = this.position + 1;
        return nextPos < this.input.length ? this.input[nextPos] : null;
    }

    skipWhitespace() {
        while (this.currentChar && /\s/.test(this.currentChar)) {
            this.advance();
        }
    }

    skipComment() {
        if (this.currentChar === "#") {
            while (this.currentChar && this.currentChar !== "\n") {
                this.advance();
            }
        }
    }

    /* ============================================================
       NOMBRES
       ============================================================ */
    readNumber() {
        let numStr = "";
        while (this.currentChar && /[0-9]/.test(this.currentChar)) {
            numStr += this.currentChar;
            this.advance();
        }
        return { type: TOKEN_TYPES.NUMBER, value: Number(numStr) };
    }

    /* ============================================================
       IDENTIFIANTS / MOTS-CLÉS / OPERATEURS TEXTUELS
       ============================================================ */
    readIdentifier() {
        let id = "";

        while (this.currentChar && /[A-Za-zÀ-ÿ0-9_]/.test(this.currentChar)) {
            id += this.currentChar;
            this.advance();
        }

        const norm = normalizeKeyword(id);

        console.log(`Identifier found: ${id} (normalized: ${norm})`);

        // MOT-CLÉ ?
        if (KEYWORDS[norm]) {
            // exception : laisser "a" en variable, même si "A" est un mot-clé
            if (norm === "A" && id === "a") {
                return { type: TOKEN_TYPES.IDENTIFIER, value: id };
            }
            return { type: KEYWORDS[norm] };
        }


        // OPERATEUR TEXTUEL ? (DIV, MOD, ET, OU, NON)
        if (OPERATORS[norm]) {
            return { type: norm };
        }

        return { type: TOKEN_TYPES.IDENTIFIER, value: id };
    }

    /* ============================================================
       CHAÎNES
       ============================================================ */
    readString() {
        this.advance(); // skip "
        let str = "";

        while (this.currentChar && this.currentChar !== '"') {
            str += this.currentChar;
            this.advance();
        }

        if (this.currentChar !== '"') {
            throw new Error("Chaîne non terminée");
        }

        this.advance(); // skip closing "
        return { type: TOKEN_TYPES.STRING, value: str };
    }

    /* ============================================================
       CARACTÈRES
       ============================================================ */
    readCharLiteral() {
        this.advance(); // skip '
        if (!this.currentChar) throw new Error("Caractère vide");

        const char = this.currentChar;
        this.advance();

        if (this.currentChar !== "'") {
            throw new Error("Caractère non terminé");
        }

        this.advance(); // skip closing '
        return { type: TOKEN_TYPES.CHAR, value: char };
    }

    /* ============================================================
       OPERATEURS / SYMBOLES
       ============================================================ */
    readOperatorOrSymbol() {
        // opérateur d'affectation ←
        if (this.currentChar === "←") {
            this.advance();
            return { type: "ASSIGN" };
        }

        if (this.currentChar === "(") {
            this.advance();
            return { type: "LPAREN", value: "(" };
        }

        if (this.currentChar === ")") {
            this.advance();
            return { type: "RPAREN", value: ")" };
        }


        // opérateurs à deux caractères
        const two = this.currentChar + this.peek();

        if (two === "<=") {
            this.advance();
            this.advance();
            return { type: "LE" };
        }
        if (two === ">=") {
            this.advance();
            this.advance();
            return { type: "GE" };
        }
        if (two === "<>") {
            this.advance();
            this.advance();
            return { type: "NEQ" };
        }

        // opérateur Unicode ≤
        if (this.currentChar === "≤") {
            this.advance();
            return { type: "LE" };
        }

        // opérateur Unicode ≥
        if (this.currentChar === "≥") {
            this.advance();
            return { type: "GE" };
        }


        // symboles simples
        const map = {
            "(": "LPAREN",
            ")": "RPAREN",
            ",": "COMMA",
            ":": "COLON",
            ";": "SEMICOLON",
            "+": "PLUS",
            "-": "MINUS",
            "*": "MULT",
            "/": "DIV",
            "<": "LT",
            ">": "GT",
            "=": "EQ"
        };

        if (map[this.currentChar]) {
            const t = map[this.currentChar];
            this.advance();
            return { type: t };
        }

        throw new Error(`Symbole inconnu : ${this.currentChar}`);
    }

    /* ============================================================
       TOKENISATION PRINCIPALE
       ============================================================ */
    tokenize() {
        const tokens = [];

        while (this.currentChar !== null) {
            this.skipWhitespace();
            this.skipComment();
            this.skipWhitespace();

            if (this.currentChar === null) break;

            if (/[0-9]/.test(this.currentChar)) {
                tokens.push(this.readNumber());
                continue;
            }

            if (/[A-Za-zÀ-ÿ_]/.test(this.currentChar)) {
                tokens.push(this.readIdentifier());
                continue;
            }

            if (this.currentChar === '"') {
                tokens.push(this.readString());
                continue;
            }

            if (this.currentChar === "'") {
                tokens.push(this.readCharLiteral());
                continue;
            }

            tokens.push(this.readOperatorOrSymbol());
        }



        tokens.push({ type: TOKEN_TYPES.EOF });

        //console.log("Tokens générés :", tokens);
        return tokens;
    }
}