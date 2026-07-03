import { TOKEN_TYPES, KEYWORDS } from "./tokens.js";
import {
    ProgramNode,
    VarDeclarationNode,
    AssignNode,
    IfNode,
    WhileNode,
    ForNode,
    WriteNode,
    ReadNode,
    BinaryOpNode,
    UnaryOpNode,
    NumberNode,
    StringNode,
    CharNode,
    BooleanNode,
    VariableNode,
    ProcedureCallNode,
    FunctionCallNode,
    ProcedureDeclarationNode,
    FunctionDeclarationNode,
    ReturnNode
} from "./ast.js";

export class Parser {
    constructor(tokens) {
        this.tokens = tokens;
        this.position = 0;
        this.current = tokens[0];
    }

    advance() {
        this.position++;
        if (this.position < this.tokens.length) {
            this.current = this.tokens[this.position];
        }
    }

    eat(type) {
        if (this.current.type === type) {
            this.advance();
        } else {
            throw new Error(
                `Erreur syntaxique : attendu ${type}, trouvé ${this.current.type}`
            );
        }
    }

    parse() {
        return this.parseProgram();
    }

    // Programme Nom
    parseProgram() {
        // Ligne "Programme nom" optionnelle
        if (this.current.type === KEYWORDS.PROGRAMME) {
            this.eat(KEYWORDS.PROGRAMME);

            // Consommer tout ce qui compose le nom (IDENTIFIER, NUMBER, etc.)
            // Lire un seul identifiant comme nom de programme
            if (this.current.type === TOKEN_TYPES.IDENTIFIER) {
                this.eat(TOKEN_TYPES.IDENTIFIER);
            }

            // Ignorer un ; éventuel après "Programme nom;"
            if (this.current.type === "SEMICOLON") {
                this.eat("SEMICOLON");
            }
        }

        const declarations = [];
        const instructions = [];

        // Déclarations globales possibles avant DEBUT
        while (
            this.current.type === KEYWORDS.VAR ||
            this.current.type === KEYWORDS.FONCTION ||
            this.current.type === KEYWORDS.PROCEDURE
        ) {
            if (this.current.type === KEYWORDS.VAR) {
                declarations.push(...this.parseVarDeclarationList());
            } else if (this.current.type === KEYWORDS.FONCTION) {
                declarations.push(this.parseFunctionDeclaration());
            } else if (this.current.type === KEYWORDS.PROCEDURE) {
                declarations.push(this.parseProcedureDeclaration());
            }
        }

        this.eat(KEYWORDS.DEBUT);

        while (
            this.current.type !== KEYWORDS.FIN &&
            this.current.type !== TOKEN_TYPES.EOF
        ) {
            if (this.current.type === "SEMICOLON") {
                this.eat("SEMICOLON");
                continue;
            }
            instructions.push(this.parseInstruction());
        }

        this.eat(KEYWORDS.FIN);

        return new ProgramNode(declarations.concat(instructions));
    }


    // Liste de déclarations : VAR x, y, z : Entier;
    parseVarDeclarationList() {
        const nodes = [];

        this.eat(KEYWORDS.VAR);

        // Lire les noms
        const names = [];
        names.push(this.current.value);
        this.eat(TOKEN_TYPES.IDENTIFIER);

        while (this.current.type === "COMMA") {
            this.eat("COMMA");
            names.push(this.current.value);
            this.eat(TOKEN_TYPES.IDENTIFIER);
        }

        // Lire :
        this.eat("COLON");

        // Lire le type
        const allowedTypes = [
            KEYWORDS.ENTIER,
            KEYWORDS.REEL,
            KEYWORDS.BOOLEEN,
            KEYWORDS.CARACTERE,
            KEYWORDS.CHAINE
        ];

        if (!allowedTypes.includes(this.current.type)) {
            throw new Error(
                `Type attendu après ':', trouvé ${this.current.type}`
            );
        }

        const varType = this.current.type;
        this.advance(); // consommer le type

        // Lire ;
        if (this.current.type === "SEMICOLON") {
            this.eat("SEMICOLON");
        }

        // Créer les déclarations
        for (const name of names) {
            nodes.push(new VarDeclarationNode(name, varType));
        }

        return nodes;
    }




    parseInstruction() {
        let node;

        switch (this.current.type) {
            case KEYWORDS.VAR:
                node = this.parseVarDeclarationList();
                // on retourne un "bloc" de déclarations, mais dans un programme
                // on les a déjà gérées en global, donc ici on peut lever une erreur
                throw new Error("Déclaration de variable non autorisée ici (utiliser VAR avant début)");
            case KEYWORDS.SI:
                node = this.parseIf();
                break;
            case KEYWORDS.TANTQUE:
                node = this.parseWhile();
                break;
            case KEYWORDS.POUR:
                node = this.parseFor();
                break;
            case KEYWORDS.LIRE:
                node = this.parseRead();
                break;
            case KEYWORDS.ECRIRE:
                node = this.parseWrite();
                break;
            case KEYWORDS.RETOURNER:
                node = this.parseReturn();
                break;
            case TOKEN_TYPES.IDENTIFIER:
                node = this.parseAssignmentOrCall();
                break;
            default:
                throw new Error(`Instruction inconnue : ${this.current.type}`);
        }

        if (this.current.type === "SEMICOLON") {
            this.eat("SEMICOLON");
        }

        return node;
    }

    // x ← expr  OU  appel de procédure
    parseAssignmentOrCall() {
        const name = this.current.value;
        this.eat(TOKEN_TYPES.IDENTIFIER);

        if (this.current.type === "LPAREN") {
            const args = this.parseArguments();
            return new ProcedureCallNode(name, args);
        }

        this.eat("ASSIGN");
        const expr = this.parseExpression();
        return new AssignNode(name, expr);
    }

    parseArguments() {
        const args = [];

        this.eat("LPAREN"); // c’est ICI qu’on consomme LPAREN

        if (this.current.type !== "RPAREN") {
            args.push(this.parseExpression());

            while (this.current.type === "COMMA") {
                this.eat("COMMA");
                args.push(this.parseExpression());
            }
        }

        this.eat("RPAREN");
        return args;
    }



    // fonction nom(Entrée ...) : Type
    parseFunctionDeclaration() {
        this.eat(KEYWORDS.FONCTION);

        // nom de la fonction
        const name = this.current.value;
        this.eat(TOKEN_TYPES.IDENTIFIER);

        // paramètres
        const params = this.parseParameters();

        // type de retour
        this.eat("COLON");
        const returnType = this.current.type; // ENTIER, REEL, etc.
        this.advance(); // consommer le type

        // point-virgule optionnel après l’en-tête
        if (this.current.type === "SEMICOLON") {
            this.eat("SEMICOLON");
        }

        // corps
        this.eat(KEYWORDS.DEBUT);

        const body = [];
        while (this.current.type !== KEYWORDS.FIN &&
            this.current.type !== TOKEN_TYPES.EOF) {
            body.push(this.parseInstruction());
        }

        this.eat(KEYWORDS.FIN);

        return new FunctionDeclarationNode(name, params, returnType, body);
    }



    // procédure exo2(Entrée a, b : Entier, Sortie m, d : Entier)
    parseProcedureDeclaration() {
        this.eat(KEYWORDS.PROCEDURE);

        const name = this.current.value;
        this.eat(TOKEN_TYPES.IDENTIFIER);

        const params = this.parseParameters();

        // point-virgule optionnel après l’en-tête
        if (this.current.type === "SEMICOLON") {
            this.eat("SEMICOLON");
        }


        this.eat(KEYWORDS.DEBUT);

        const body = [];
        while (this.current.type !== KEYWORDS.FIN &&
            this.current.type !== TOKEN_TYPES.EOF) {
            body.push(this.parseInstruction());
        }

        this.eat(KEYWORDS.FIN);

        return new ProcedureDeclarationNode(name, params, body);
    }

    // (Entrée a, b : Entier, Sortie m, d : Entier)
    parseParameters() {
        const params = [];

        this.eat("LPAREN");

        while (this.current.type !== "RPAREN") {
            let mode = null;

            // ENTREE / SORTIE optionnels
            if (this.current.type === KEYWORDS.ENTREE) {
                mode = "ENTREE";
                this.eat(KEYWORDS.ENTREE);
            } else if (this.current.type === KEYWORDS.SORTIE) {
                mode = "SORTIE";
                this.eat(KEYWORDS.SORTIE);
            }

            // noms des paramètres
            const names = [];
            names.push(this.current.value);
            this.eat(TOKEN_TYPES.IDENTIFIER);

            while (this.current.type === "COMMA") {
                this.eat("COMMA");
                names.push(this.current.value);
                this.eat(TOKEN_TYPES.IDENTIFIER);
            }

            // type
            this.eat("COLON");

            const paramType = this.current.type; // ENTIER, REEL, etc.
            this.advance(); // consommer le type


            // enregistrer chaque paramètre
            for (const name of names) {
                params.push({ name, type: paramType, mode });
            }

            // virgule entre groupes de paramètres
            if (this.current.type === "COMMA") {
                this.eat("COMMA");
                continue;
            } else {
                break;
            }
        }

        this.eat("RPAREN");
        return params;
    }


    // si expr alors ... sinon ... fin si
    parseIf() {
        this.eat(KEYWORDS.SI);
        const condition = this.parseExpression();
        this.eat(KEYWORDS.ALORS);

        const thenBlock = [];
        while (this.current.type !== KEYWORDS.SINON &&
            this.current.type !== KEYWORDS.FINSI &&
            this.current.type !== TOKEN_TYPES.EOF) {
            thenBlock.push(this.parseInstruction());
        }

        let elseBlock = null;

        if (this.current.type === KEYWORDS.SINON) {
            this.eat(KEYWORDS.SINON);
            elseBlock = [];
            while (this.current.type !== KEYWORDS.FINSI &&
                this.current.type !== TOKEN_TYPES.EOF) {
                elseBlock.push(this.parseInstruction());
            }
        }

        this.eat(KEYWORDS.FINSI);

        return new IfNode(condition, thenBlock, elseBlock);
    }

    // tantque expr faire ... fin tantque
    parseWhile() {
        this.eat(KEYWORDS.TANTQUE);
        const condition = this.parseExpression();
        this.eat(KEYWORDS.FAIRE);

        const body = [];
        while (this.current.type !== KEYWORDS.FINTANTQUE &&
            this.current.type !== TOKEN_TYPES.EOF) {
            body.push(this.parseInstruction());
        }

        this.eat(KEYWORDS.FINTANTQUE);

        return new WhileNode(condition, body);
    }

    // pour i de expr à expr [pas expr] faire ... fin pour
    parseFor() {
        this.eat(KEYWORDS.POUR);

        const variable = this.current.value;
        this.eat(TOKEN_TYPES.IDENTIFIER);

        this.eat(KEYWORDS.DE);

        const start = this.parseExpression();

        this.eat(KEYWORDS.A);

        const end = this.parseExpression();

        let step = null;
        if (this.current.type === KEYWORDS.PAS) {
            this.eat(KEYWORDS.PAS);
            step = this.parseExpression();
        }

        this.eat(KEYWORDS.FAIRE);

        const body = [];
        while (this.current.type !== KEYWORDS.FINPOUR &&
            this.current.type !== TOKEN_TYPES.EOF) {
            body.push(this.parseInstruction());
        }

        this.eat(KEYWORDS.FINPOUR);

        return new ForNode(variable, start, end, step, body);
    }

    // Lire x
    parseRead() {
        this.eat(KEYWORDS.LIRE);

        const name = this.current.value;
        this.eat(TOKEN_TYPES.IDENTIFIER);

        return new ReadNode(name);
    }

    // Écrire expr, expr, ...
    // Écrire expr, expr, ...
    parseWrite() {
        this.eat(KEYWORDS.ECRIRE);

        const values = [];

        // Variante avec parenthèses : Écrire(a, b, c)
        let hasParens = false;
        if (this.current.type === "LPAREN") {
            hasParens = true;
            this.eat("LPAREN");
        }

        // Première expression
        values.push(this.parseExpression());

        // Virgules : Écrire(a, b, c)
        while (this.current.type === "COMMA") {
            this.eat("COMMA");
            values.push(this.parseExpression());
        }

        // Fermeture des parenthèses si présentes
        if (hasParens) {
            this.eat("RPAREN");
        }

        return new WriteNode(values);
    }


    // retourner expr
    parseReturn() {
        this.eat(KEYWORDS.RETOURNER);
        const expr = this.parseExpression();
        return new ReturnNode(expr);
    }

    /* ============================
       EXPRESSIONS
       ============================ */
    parseExpression() {
        return this.parseLogical();
    }

    parseLogical() {
        let node = this.parseComparison();

        while (this.current.type === "ET" || this.current.type === "OU") {
            const op = this.current.type;
            this.advance();
            node = new BinaryOpNode(node, op, this.parseComparison());
        }

        return node;
    }

    parseComparison() {
        let node = this.parseArithmetic();

        const ops = ["EQ", "NEQ", "LT", "GT", "LE", "GE"];

        while (ops.includes(this.current.type)) {
            const op = this.current.type;
            this.advance();
            node = new BinaryOpNode(node, op, this.parseArithmetic());
        }

        return node;
    }

    parseArithmetic() {
        let node = this.parseTerm();

        while (this.current.type === "PLUS" || this.current.type === "MINUS") {
            const op = this.current.type;
            this.advance();
            node = new BinaryOpNode(node, op, this.parseTerm());
        }

        return node;
    }

    parseTerm() {
        let node = this.parseFactor();

        while (this.current.type === "MULT" ||
            this.current.type === "DIV" ||
            this.current.type === "MOD") {
            const op = this.current.type;
            this.advance();
            node = new BinaryOpNode(node, op, this.parseFactor());
        }

        return node;
    }

    // FACTEUR : nombre, variable, appel de fonction, parenthèses
    parseFactor() {
        const token = this.current;

        // nombre
        if (token.type === TOKEN_TYPES.NUMBER) {
            this.eat(TOKEN_TYPES.NUMBER);
            return new NumberNode(token.value);
        }

        // chaîne
        if (token.type === TOKEN_TYPES.STRING) {
            this.eat(TOKEN_TYPES.STRING);
            return new StringNode(token.value);
        }

        // caractère
        if (token.type === TOKEN_TYPES.CHAR) {
            this.eat(TOKEN_TYPES.CHAR);
            return new CharNode(token.value);
        }


        // identifiant : variable ou appel de fonction
        if (token.type === TOKEN_TYPES.IDENTIFIER) {
            const name = token.value;
            this.eat(TOKEN_TYPES.IDENTIFIER);

            // appel de fonction : nom(...)
            if (this.current.type === "LPAREN") {
                const args = this.parseArguments(); // NE PAS manger LPAREN ici
                return new FunctionCallNode(name, args);
            }

            // sinon : simple variable
            return new VariableNode(name);
        }

        // parenthèses : (expression)
        if (this.current.type === "LPAREN") {
            this.eat("LPAREN");
            const expr = this.parseExpression();
            this.eat("RPAREN");
            return expr;
        }

        throw new Error(`Facteur inattendu : ${this.current.type}`);
    }

}