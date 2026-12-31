export * as IntegrationConnection from "./connection.js"

import { Connection } from "@opencode/schema/connection"

export const CredentialInfo = Connection.CredentialInfo
export type CredentialInfo = Connection.CredentialInfo

export const EnvInfo = Connection.EnvInfo
export type EnvInfo = Connection.EnvInfo

export const Info = Connection.Info
export type Info = Connection.Info

export const Status = Connection.Status
export type Status = Connection.Status

/**
 * Identity of an access choice; labels and refreshed token values do not identify a new connection.
 * @ensures implies(connection === undefined, result === undefined)
 * @ensures implies(connection !== undefined && connection.type === "credential", result === "credential:" + connection.id)
 * @ensures implies(connection !== undefined && connection.type === "env", result === "env:" + connection.name)
 */
export function key(
  connection:
    | { readonly type: "credential"; readonly id: string }
    | { readonly type: "env"; readonly name: string }
    | undefined,
) {
  if (!connection) return undefined
  return connection.type === "credential" ? `credential:${connection.id}` : `env:${connection.name}`
}
