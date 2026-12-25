# 04 BITCOIN DATA MODEL

## Compact archive contract
Manifest contains schema version, mainnet identifier, inclusive height ranges, source URLs, retrieval UTC, block hashes, checksums and data rights. Block records carry height, hash, prevHash, headerTime, ordered transaction references and optional sourced pool attribution. Transaction records carry txid, position, coinbase flag, ordered inputs referencing prior txid and output index, and outputs with index, script hex and value in integer satoshis. Use decimal strings on disk and BigInt for arithmetic. Preserve raw script types including early pay-to-public-key. Index occurrences by block hash and transaction position so duplicate historical transaction IDs do not collapse history.

## Reconstruction
Generate the small fixture reproducibly from public mainnet records. Respect provider terms and rate limits. Cache only necessary fields. Cross-check anchor hashes and amounts with an independent explorer. Document provenance and distinguish cross-checks from full consensus validation. Genesis has a recorded 50 BTC output excluded from spendable balances. Track coinbase maturity separately. Group by exact locking script by default. An address is a label where defined. Wallet creation and common ownership cannot be read from first appearance.

Apply each block in transaction order. Remove spent outputs, add new ones, update balances and append undo records including the consumed outputs. Undo transactions in reverse order. Compute ordinary fees from input totals less output totals. Never treat fees as fresh issuance. On long jumps restore the nearest earlier checkpoint then apply changes. Store boundary dependencies or start from a valid checkpoint. Do not fabricate an empty state for a modern block. On a changed parent roll back to the common ancestor or mark the window stale and reload.

## Interpretation
Separate recorded chain facts, measured observations, sampled estimates and published hypotheses. Attach provenance, time, coverage and caveats. Model transaction edges through the transaction itself. Several inputs funding several outputs reveal no unique allocation. Never animate invented one-to-one coin paths. Keep known public exchange labels optional and dated. Historical early-miner patterns may be highlighted as published hypotheses only. Do not infer identities from them.

Reference https://developer.bitcoin.org/devguide/transactions.html
