#![no_std]

use soroban_sdk::{contract, contractimpl, contracttype, token, Address, BytesN, Env, Vec};

// SOLO STELLAR TESTNET. SE RECHAZA EL DESPLIEGUE EN OTRAS REDES.
const TESTNET: [u8; 32] = [
    206, 224, 48, 45, 89, 132, 77, 50, 189, 202, 145, 92, 130, 3, 221, 68, 179, 63, 187, 126, 220,
    25, 5, 30, 163, 122, 190, 223, 40, 236, 212, 114,
];

#[contracttype]
#[derive(Clone)]
enum Key {
    Foundation,
    Donor,
    Recipient,
    Token,
    Seal(u32),
    Campaign(u32),
    Payment(BytesN<32>),
    Proof(u32, u32),
}

#[contracttype]
#[derive(Clone)]
pub struct Budget {
    pub org: u32,
    pub amounts: Vec<i128>,
    pub goal: i128,
    pub received: i128,
    pub balance: i128,
    pub next: u32,
}

#[contract]
pub struct Renova;

fn account(env: &Env, key: Key) -> Address {
    env.storage().instance().get(&key).unwrap()
}

fn check_seal(env: &Env, org: u32) {
    assert!(env
        .storage()
        .persistent()
        .get::<_, bool>(&Key::Seal(org))
        .unwrap_or(false));
}

#[contractimpl]
impl Renova {
    pub fn __constructor(
        env: Env,
        foundation: Address,
        donor: Address,
        recipient: Address,
        asset: Address,
    ) {
        assert_eq!(
            env.ledger().network_id(),
            BytesN::from_array(&env, &TESTNET)
        );
        assert!(foundation != donor && foundation != recipient && donor != recipient);
        let store = env.storage().instance();
        store.set(&Key::Foundation, &foundation);
        store.set(&Key::Donor, &donor);
        store.set(&Key::Recipient, &recipient);
        store.set(&Key::Token, &asset);
    }

    // SOLO LA FUNDACION HABILITA O REVOCA A UNA ORGANIZACION.
    pub fn seal(env: Env, org: u32, active: bool) {
        account(&env, Key::Foundation).require_auth();
        env.storage().persistent().set(&Key::Seal(org), &active);
    }

    pub fn open(env: Env, id: u32, org: u32, amounts: Vec<i128>) {
        account(&env, Key::Foundation).require_auth();
        check_seal(&env, org);
        assert!(!env.storage().persistent().has(&Key::Campaign(id)));
        assert!((2..=5).contains(&amounts.len()));
        let mut goal = 0i128;
        for amount in amounts.iter() {
            assert!(amount > 0);
            goal = goal.checked_add(amount).unwrap();
        }
        let budget = Budget {
            org,
            amounts,
            goal,
            received: 0,
            balance: 0,
            next: 1,
        };
        env.storage().persistent().set(&Key::Campaign(id), &budget);
    }

    pub fn budget(env: Env, id: u32) -> Budget {
        env.storage().persistent().get(&Key::Campaign(id)).unwrap()
    }

    // LOS APORTES DE PRUEBA PASAN AL CONTRATO Y SE CONTABILIZAN POR CAMPAÑA.
    pub fn fund(env: Env, id: u32, from: Address, amount: i128, reference: BytesN<32>) {
        assert!(from == account(&env, Key::Donor) || from == account(&env, Key::Foundation));
        from.require_auth();
        let mut budget = Self::budget(env.clone(), id);
        check_seal(&env, budget.org);
        assert!(amount > 0 && amount <= budget.goal - budget.received);
        assert!(!env
            .storage()
            .persistent()
            .has(&Key::Payment(reference.clone())));
        budget.received += amount;
        budget.balance += amount;
        env.storage()
            .persistent()
            .set(&Key::Payment(reference), &id);
        env.storage().persistent().set(&Key::Campaign(id), &budget);
        token::Client::new(&env, &account(&env, Key::Token)).transfer(
            &from,
            &env.current_contract_address(),
            &amount,
        );
    }

    // UN SOLO DESEMBOLSO POR HITO, AL DESTINO FIJADO AL DESPLEGAR.
    pub fn release(env: Env, id: u32, index: u32, proof: BytesN<32>) {
        account(&env, Key::Foundation).require_auth();
        let mut budget = Self::budget(env.clone(), id);
        check_seal(&env, budget.org);
        assert!(budget.next == index && index <= budget.amounts.len());
        assert!(proof != BytesN::from_array(&env, &[0; 32]));
        let amount = budget.amounts.get(index - 1).unwrap();
        assert!(budget.balance >= amount);
        budget.balance -= amount;
        budget.next += 1;
        env.storage()
            .persistent()
            .set(&Key::Proof(id, index), &proof);
        env.storage().persistent().set(&Key::Campaign(id), &budget);
        token::Client::new(&env, &account(&env, Key::Token)).transfer(
            &env.current_contract_address(),
            &account(&env, Key::Recipient),
            &amount,
        );
    }

    pub fn proof(env: Env, id: u32, index: u32) -> Option<BytesN<32>> {
        env.storage().persistent().get(&Key::Proof(id, index))
    }
}

#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::{
        testutils::{Address as _, Ledger as _},
        vec,
    };

    #[test]
    fn escrow_and_guards() {
        let env = Env::default();
        env.ledger().set_network_id(TESTNET);
        env.mock_all_auths();
        let admin = Address::generate(&env);
        let donor = Address::generate(&env);
        let dest = Address::generate(&env);
        let token = env
            .register_stellar_asset_contract_v2(admin.clone())
            .address();
        token::StellarAssetClient::new(&env, &token).mint(&donor, &200);
        let asset = token::Client::new(&env, &token);
        let id = env.register(Renova, (&admin, &donor, &dest, &token));
        let c = RenovaClient::new(&env, &id);
        let amounts = vec![&env, 60i128, 40i128];
        assert!(c.try_open(&1, &7, &amounts).is_err());
        c.seal(&7, &true);
        c.open(&1, &7, &amounts);
        assert!(c.try_open(&1, &7, &amounts).is_err());
        let p = BytesN::from_array(&env, &[9u8; 32]);
        let q = BytesN::from_array(&env, &[3u8; 32]);
        assert!(c.try_release(&1, &1, &p).is_err());
        assert!(c.try_fund(&1, &dest, &50, &p).is_err());
        c.fund(&1, &donor, &60, &p);
        assert!(c.try_fund(&1, &donor, &40, &p).is_err());
        assert!(c.try_fund(&1, &donor, &41, &q).is_err());
        assert!(c.try_release(&1, &2, &q).is_err());
        c.seal(&7, &false);
        assert!(c.try_release(&1, &1, &p).is_err());
        c.seal(&7, &true);
        c.release(&1, &1, &p);
        assert_eq!(c.proof(&1, &1), Some(p.clone()));
        assert!(c.try_release(&1, &1, &p).is_err());
        c.fund(&1, &donor, &40, &q);
        c.release(&1, &2, &q);
        assert_eq!(asset.balance(&id), 0);
        assert_eq!(asset.balance(&dest), 100);
        assert_eq!(c.budget(&1).balance, 0);
    }

    // ENSAYAR EL MISMO BINARIO QUE SE INCLUYE EN EL BACKEND.
    #[test]
    fn packaged_wasm() {
        let env = Env::default();
        env.ledger().set_network_id(TESTNET);
        env.mock_all_auths();
        let admin = Address::generate(&env);
        let donor = Address::generate(&env);
        let dest = Address::generate(&env);
        let token = env
            .register_stellar_asset_contract_v2(admin.clone())
            .address();
        let wasm: &[u8] = include_bytes!("../../../backend/contract/renova_escrow.wasm");
        let id = env.register(wasm, (&admin, &donor, &dest, &token));
        let client = RenovaClient::new(&env, &id);
        client.seal(&8, &true);
        client.open(&42, &8, &vec![&env, 30i128, 70i128]);
        token::StellarAssetClient::new(&env, &token).mint(&donor, &100);
        client.fund(&42, &donor, &100, &BytesN::from_array(&env, &[1; 32]));
        client.release(&42, &1, &BytesN::from_array(&env, &[2; 32]));
        assert_eq!(client.budget(&42).balance, 70);
        assert_eq!(token::Client::new(&env, &token).balance(&dest), 30);
    }

    #[test]
    fn foundation_must_sign() {
        let env = Env::default();
        env.ledger().set_network_id(TESTNET);
        let id = env.register(
            Renova,
            (
                Address::generate(&env),
                Address::generate(&env),
                Address::generate(&env),
                Address::generate(&env),
            ),
        );
        let c = RenovaClient::new(&env, &id);
        assert!(c.try_seal(&7, &true).is_err());
    }
}
