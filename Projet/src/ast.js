// Programme complet
export class ProgramNode {
    constructor(instructions) {
        this.type = "Program";
        this.instructions = instructions; // déclarations + instructions
    }
}

// VAR x : Entier
export class VarDeclarationNode {
    constructor(name, varType) {
        this.type = "VarDeclaration";
        this.name = name;
        this.varType = varType;
    }
}

// x ← expr
export class AssignNode {
    constructor(name, expression) {
        this.type = "Assign";
        this.name = name;
        this.expression = expression;
    }
}

// si ... alors ... sinon ... fin si
export class IfNode {
    constructor(condition, thenBlock, elseBlock) {
        this.type = "If";
        this.condition = condition;
        this.thenBlock = thenBlock;
        this.elseBlock = elseBlock;
    }
}

// tantque ... faire ... fin tantque
export class WhileNode {
    constructor(condition, body) {
        this.type = "While";
        this.condition = condition;
        this.body = body;
    }
}

// pour ... de ... à ... pas ... faire ... fin pour
export class ForNode {
    constructor(variable, start, end, step, body) {
        this.type = "For";
        this.variable = variable;
        this.start = start;
        this.end = end;
        this.step = step;
        this.body = body;
    }
}

// Écrire(...)
export class WriteNode {
    constructor(values) {
        this.type = "Write";
        this.values = values;
    }
}

// Lire x
export class ReadNode {
    constructor(name) {
        this.type = "Read";
        this.name = name;
    }
}

// a + b, a DIV b, a ET b...
export class BinaryOpNode {
    constructor(left, op, right) {
        this.type = "BinaryOp";
        this.left = left;
        this.op = op;
        this.right = right;
    }
}

// NON x, -x
export class UnaryOpNode {
    constructor(op, expr) {
        this.type = "UnaryOp";
        this.op = op;
        this.expr = expr;
    }
}

// littéraux
export class NumberNode {
    constructor(value) {
        this.type = "Number";
        this.value = value;
    }
}

export class StringNode {
    constructor(value) {
        this.type = "String";
        this.value = value;
    }
}

export class CharNode {
    constructor(value) {
        this.type = "Char";
        this.value = value;
    }
}

export class BooleanNode {
    constructor(value) {
        this.type = "Boolean";
        this.value = value;
    }
}

// variable
export class VariableNode {
    constructor(name) {
        this.type = "Variable";
        this.name = name;
    }
}

// appel de procédure
export class ProcedureCallNode {
    constructor(name, args) {
        this.type = "ProcedureCall";
        this.name = name;
        this.args = args;
    }
}

// appel de fonction
export class FunctionCallNode {
    constructor(name, args) {
        this.type = "FunctionCall";
        this.name = name;
        this.args = args;
    }
}

// déclaration de procédure
export class ProcedureDeclarationNode {
    constructor(name, params, body) {
        this.type = "ProcedureDeclaration";
        this.name = name;
        this.params = params; // {name, type, mode}
        this.body = body;
    }
}

// déclaration de fonction
export class FunctionDeclarationNode {
    constructor(name, params, returnType, body) {
        this.type = "FunctionDeclaration";
        this.name = name;
        this.params = params; // {name, type, mode}
        this.returnType = returnType;
        this.body = body;
    }
}

// retourner expr
export class ReturnNode {
    constructor(expression) {
        this.type = "Return";
        this.expression = expression;
    }
}