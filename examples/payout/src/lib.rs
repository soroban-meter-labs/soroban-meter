#![no_std]
use soroban_sdk::{contract, contractimpl, token::TokenClient, Address, Env, Vec};

#[contract]
pub struct Payout;

#[contractimpl]
impl Payout {
    /// Pay `amount` of `token` from `from` to every address in `recipients`.
    ///
    /// The list has no length check on purpose: `meter capacity` finds how long it can be.
    pub fn pay(env: Env, token: Address, from: Address, recipients: Vec<Address>, amount: i128) {
        from.require_auth();
        let client = TokenClient::new(&env, &token);
        for to in recipients.iter() {
            client.transfer(&from, &to, &amount);
        }
    }
}

#[cfg(test)]
mod test;
