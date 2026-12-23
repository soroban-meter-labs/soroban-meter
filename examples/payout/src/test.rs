use super::{Payout, PayoutClient};
use soroban_sdk::{
    testutils::Address as _,
    token::{StellarAssetClient, TokenClient},
    vec, Address, Env,
};

/// Register the contract and a token, and give `from` a balance of 100.
fn setup(env: &Env) -> (PayoutClient<'_>, TokenClient<'_>, Address) {
    let from = Address::generate(env);
    let token = env
        .register_stellar_asset_contract_v2(Address::generate(env))
        .address();
    StellarAssetClient::new(env, &token)
        .mock_all_auths()
        .mint(&from, &100);
    let payout = PayoutClient::new(env, &env.register(Payout, ()));
    (payout, TokenClient::new(env, &token), from)
}

#[test]
fn pays_every_recipient() {
    let env = Env::default();
    let (payout, token, from) = setup(&env);
    let (a, b) = (Address::generate(&env), Address::generate(&env));

    payout.mock_all_auths().pay(
        &token.address,
        &from,
        &vec![&env, a.clone(), b.clone()],
        &30,
    );

    assert_eq!(token.balance(&a), 30);
    assert_eq!(token.balance(&b), 30);
    assert_eq!(token.balance(&from), 40);
}

#[test]
fn pays_nobody_when_the_balance_runs_out() {
    let env = Env::default();
    let (payout, token, from) = setup(&env);
    let (a, b) = (Address::generate(&env), Address::generate(&env));

    let result = payout.mock_all_auths().try_pay(
        &token.address,
        &from,
        &vec![&env, a.clone(), b.clone()],
        &60,
    );

    assert!(result.is_err());
    assert_eq!(token.balance(&a), 0);
    assert_eq!(token.balance(&from), 100);
}

#[test]
fn needs_the_payer_to_authorize() {
    let env = Env::default();
    let (payout, token, from) = setup(&env);
    let to = Address::generate(&env);

    let result = payout.try_pay(&token.address, &from, &vec![&env, to.clone()], &1);

    assert!(result.is_err());
    assert_eq!(token.balance(&to), 0);
}
