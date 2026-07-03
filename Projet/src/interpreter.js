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

/* ============================
   ENVIRONNEMENT
   ============================ */
class Environment {
    constructor(parent = null) {
        this.parent = parent;
        this.variables = {};
    }

    declare(name, value) {
        if (this.variables[name] !== undefined) {
            throw new Error(`Variable déjà déclarée : ${name}`);
        }
        this.variables[name] = value;
    }

    set(name, value) {
        if (this.variables[name] !== undefined) {
            this.variables[name] = value;
            return;
        }
        if (this.parent !== null) {
            this.parent.set(name, value);
            return;
        }
        throw new Error(`Variable non déclarée : ${name}`);
    }

    get(name) {
        if (this.variables[name] !== undefined) {
            return this.variables[name];
        }
        if (this.parent !== null) {
            return this.parent.get(name);
        }
        throw new Error(`Variable non déclarée : ${name}`);
    }
}

class ReturnSignal {
    constructor(value) {
        this.value = value;
    }
}

/* ============================
   PILE D’APPELS
   ============================ */
class CallStack {
    constructor() {
        this.stack = [];
    }

    push(env) {
        this.stack.push(env);
    }

    pop() {
        return this.stack.pop();
    }

    current() {
        return this.stack[this.stack.length - 1];
    }
}

/* ============================
   INTERPRÉTEUR
   ============================ */
export class Interpreter {
    constructor(inputCallback = null, outputCallback = null) {
        this.globalEnv = new Environment();
        this.callStack = new CallStack();
        this.callStack.push(this.globalEnv);

        this.inputCallback = inputCallback || (() => prompt("Entrée :"));
        this.outputCallback = outputCallback || ((msg) => console.log(msg));

        this.functions = {};
        this.procedures = {};
    }

    run(ast) {
        return this.visit(ast);
    }

    visit(node) {
        const method = "visit" + node.type;
        if (!this[method]) {
            throw new Error(`Méthode visit manquante : ${method}`);
        }
        return this[method](node);
    }

    /* ============================
       PROGRAMME
       ============================ */
    async visitProgram(node) {
        // 1. enregistrer fonctions / procédures + déclarations globales
        for (const instr of node.instructions) {
            if (instr.type === "FunctionDeclaration") {
                await this.visitFunctionDeclaration(instr);
            } else if (instr.type === "ProcedureDeclaration") {
                await this.visitProcedureDeclaration(instr);
            } else if (instr.type === "VarDeclaration") {
                await this.visitVarDeclaration(instr);
            }
        }

        // 2. exécuter les instructions "non déclaratives"
        for (const instr of node.instructions) {
            if (
                instr.type === "FunctionDeclaration" ||
                instr.type === "ProcedureDeclaration" ||
                instr.type === "VarDeclaration"
            ) {
                continue;
            }
            await this.visit(instr);
        }
    }

    /* ============================
       DÉCLARATIONS
       ============================ */
    async visitVarDeclaration(node) {
        this.callStack.current().declare(node.name, { kind: "var", value: null });
    }

    async visitFunctionDeclaration(node) {
        this.functions[node.name] = node;
    }

    async visitProcedureDeclaration(node) {
        this.procedures[node.name] = node;
    }

    /* ============================
       AFFECTATION
       ============================ */
    async visitAssign(node) {
        const value = await this.visit(node.expression);
        const env = this.callStack.current();

        let current;
        try {
            current = env.get(node.name);
        } catch {
            // si non déclaré, on peut lever une erreur ou déclarer implicitement
            throw new Error(`Variable non déclarée : ${node.name}`);
        }

        if (current && typeof current === "object" && current.kind === "var") {
            current.value = value;
        } else {
            env.set(node.name, { kind: "var", value });
        }
    }

    /* ============================
       LIRE
       ============================ */
    async visitRead(node) {
        const input = await this.inputCallback();
        const num = isNaN(input) ? input : Number(input);

        const env = this.callStack.current();
        let current;
        try {
            current = env.get(node.name);
        } catch {
            env.declare(node.name, { kind: "var", value: num });
            return;
        }

        if (current && typeof current === "object" && current.kind === "var") {
            current.value = num;
        } else {
            env.set(node.name, { kind: "var", value: num });
        }
    }

    /* ============================
       ÉCRIRE
       ============================ */
    async visitWrite(node) {
        const values = [];
        for (const v of node.values) {
            values.push(await this.visit(v));
        }
        this.outputCallback(values.join(" "));
    }

    /* ============================
       APPEL DE FONCTION
       ============================ */
    async visitFunctionCall(node) {
        const fn = this.functions[node.name];
        if (!fn) {
            throw new Error(`Fonction inconnue : ${node.name}`);
        }

        const callerEnv = this.callStack.current();
        const newEnv = new Environment(callerEnv);
        this.callStack.push(newEnv);

        // paramètres
        for (let i = 0; i < fn.params.length; i++) {
            const param = fn.params[i];
            const argExpr = node.args[i];
            const val = await this.visit(argExpr);
            newEnv.declare(param.name, { kind: "var", value: val });
        }

        let returnValue = null;

        try {
            for (const instr of fn.body) {
                const result = await this.visit(instr);
                if (result instanceof ReturnSignal) {
                    returnValue = result.value;
                    break;
                }
            }
        } finally {
            this.callStack.pop();
        }

        return returnValue;
    }


    /* ============================
       APPEL DE PROCÉDURE (Entrée / Sortie)
       ============================ */
    async visitProcedureCall(node) {
        const proc = this.procedures[node.name];
        if (!proc) {
            throw new Error(`Procédure inconnue : ${node.name}`);
        }

        const callerEnv = this.callStack.current();
        const newEnv = new Environment(callerEnv);
        this.callStack.push(newEnv);

        const outputBindings = [];

        for (let i = 0; i < proc.params.length; i++) {
            const param = proc.params[i];
            const argExpr = node.args[i];

            if (param.mode === "SORTIE") {
                // on attend une variable en argument
                if (!(argExpr instanceof VariableNode)) {
                    throw new Error(
                        `Paramètre SORTIE ${param.name} doit être une variable`
                    );
                }
                const outName = argExpr.name;
                let currentVal;
                try {
                    currentVal = callerEnv.get(outName);
                } catch {
                    callerEnv.declare(outName, { kind: "var", value: null });
                    currentVal = callerEnv.get(outName);
                }

                newEnv.declare(param.name, {
                    kind: "var",
                    value: currentVal && currentVal.kind === "var" ?
                        currentVal.value : null
                });

                outputBindings.push({ paramName: param.name, outName });
            } else {
                // ENTREE ou null
                const val = await this.visit(argExpr);
                newEnv.declare(param.name, { kind: "var", value: val });
            }
        }

        try {
            for (const instr of proc.body) {
                const result = await this.visit(instr);
                if (result instanceof ReturnSignal) {
                    // retour dans une procédure : ignoré
                    break;
                }
            }
        } finally {
            this.callStack.pop();
        }

        // recopier les SORTIE vers l'environnement appelant
        for (const binding of outputBindings) {
            const local = newEnv.get(binding.paramName);
            const value = local && local.kind === "var" ? local.value : local;
            const current = callerEnv.get(binding.outName);
            if (current && current.kind === "var") {
                current.value = value;
            } else {
                callerEnv.set(binding.outName, { kind: "var", value });
            }
        }
    }

    /* ============================
       CONDITIONS / BOUCLES
       ============================ */
    async visitIf(node) {
        const cond = await this.visit(node.condition);
        const block = cond ? node.thenBlock : node.elseBlock;

        if (!block) return;

        for (const instr of block) {
            const result = await this.visit(instr);
            if (result instanceof ReturnSignal) {
                // on propage le signal vers l'appelant (fonction/procédure)
                return result;
            }
        }
    }

    async visitWhile(node) {
        while (await this.visit(node.condition)) {
            for (const instr of node.body) {
                const result = await this.visit(instr);
                if (result instanceof ReturnSignal) {
                    return result;
                }
            }
        }
    }

    async visitFor(node) {
        const env = this.callStack.current();

        let i = await this.visit(node.start);
        const end = await this.visit(node.end);
        const step = node.step ? await this.visit(node.step) : 1;

        env.set(node.variable, { kind: "var", value: i });

        while ((step > 0 && i <= end) || (step < 0 && i >= end)) {
            for (const instr of node.body) {
                const result = await this.visit(instr);
                if (result instanceof ReturnSignal) {
                    return result;
                }
            }
            i += step;
            const current = env.get(node.variable);
            if (current && current.kind === "var") {
                current.value = i;
            } else {
                env.set(node.variable, { kind: "var", value: i });
            }
        }
    }


    /* ============================
       RETOURNER
       ============================ */
    async visitReturn(node) {
        return new ReturnSignal(await this.visit(node.expression));
    }

    /* ============================
       EXPRESSIONS
       ============================ */
    async visitBinaryOp(node) {
        const left = await this.visit(node.left);
        const right = await this.visit(node.right);

        switch (node.op) {
            case "PLUS":
                return left + right;
            case "MINUS":
                return left - right;
            case "MULT":
                return left * right;
            case "DIV":
                return Math.floor(left / right);
            case "MOD":
                return left % right;

            case "EQ":
                return left === right;
            case "NEQ":
                return left !== right;
            case "LT":
                return left < right;
            case "GT":
                return left > right;
            case "LE":
                return left <= right;
            case "GE":
                return left >= right;

            case "ET":
                return !!left && !!right;
            case "OU":
                return !!left || !!right;
        }

        throw new Error(`Opérateur inconnu : ${node.op}`);
    }

    async visitUnaryOp(node) {
        const val = await this.visit(node.expr);
        if (node.op === "NON") return !val;
        if (node.op === "MINUS") return -val;
        throw new Error(`Opérateur unaire inconnu : ${node.op}`);
    }

    /* ============================
       LITTÉRAUX
       ============================ */
    visitNumber(node) { return node.value; }
    visitString(node) { return node.value; }
    visitChar(node) { return node.value; }
    visitBoolean(node) { return node.value; }

    /* ============================
       VARIABLE
       ============================ */
    visitVariable(node) {
        const value = this.callStack.current().get(node.name);
        if (value && typeof value === "object" && value.kind === "var") {
            return value.value;
        }
        return value;
    }
}