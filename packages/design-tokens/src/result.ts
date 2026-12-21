/** The result of every check: `ok` and a plain sentence per problem (empty when ok). Same shape as `validateManifest` in the kit. */
export interface CheckResult {
  ok: boolean;
  errors: string[];
}
