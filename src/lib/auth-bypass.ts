/** Só pra testar telas logadas em dev. Nunca liga em produção, mesmo com a variável setada. */
export const authBypass = () => process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_DEMO_NO_AUTH === "1";
