import { useState } from 'react'
import { ethers } from 'ethers'
import Link from 'next/link'
import MyToken from '../constants/MyToken.json'

export default function Token() {
  const [account, setAccount] = useState(null)
  const [loading, setLoading] = useState(false)
  const [tokenBalance, setTokenBalance] = useState(null)
  const [totalSupply, setTotalSupply] = useState(null)
  const [tokenName, setTokenName] = useState(null)
  const [tokenSymbol, setTokenSymbol] = useState(null)

  // Transfer states
  const [transferTo, setTransferTo] = useState('')
  const [transferAmount, setTransferAmount] = useState('')
  const [transferStatus, setTransferStatus] = useState(null)
  const [transferHash, setTransferHash] = useState(null)
  const [transferError, setTransferError] = useState(null)

  // Check balance states
  const [checkAddress, setCheckAddress] = useState('')
  const [checkedBalance, setCheckedBalance] = useState(null)
  const [checkError, setCheckError] = useState(null)

  const getContract = async (needSigner = false) => {
    const provider = new ethers.BrowserProvider(window.ethereum)
    const signerOrProvider = needSigner ? await provider.getSigner() : provider

    return new ethers.Contract(
      process.env.NEXT_PUBLIC_OKUNS_ADDRESS,
      MyToken,
      signerOrProvider
    )
  }

  const connectWallet = async () => {
    if (!window.ethereum) {
      alert('Please install MetaMask')
      return
    }

    try {
      setLoading(true)
      const provider = new ethers.BrowserProvider(window.ethereum)
      const accounts = await provider.send('eth_requestAccounts', [])
      const userAccount = accounts[0]
      setAccount(userAccount)

      // Get contract with signer to read user specific data
      const contract = await getContract(true)

      // Read token info — these are all free view functions
      const name = await contract.name()
      const symbol = await contract.symbol()
      const supply = await contract.totalSupply()
      const balance = await contract.balanceOf(userAccount)

      setTokenName(name)
      setTokenSymbol(symbol)

      // formatUnits converts from wei-like units to readable number
      // ERC20 tokens use 18 decimals just like ETH
      setTotalSupply(parseFloat(ethers.formatUnits(supply, 18)).toLocaleString())
      setTokenBalance(parseFloat(ethers.formatUnits(balance, 18)).toLocaleString())

    } catch (error) {
      console.error(error)
      alert('Failed to connect wallet')
    } finally {
      setLoading(false)
    }
  }

  const transferTokens = async () => {
    if (!transferTo || !transferAmount) return

    if (!ethers.isAddress(transferTo)) {
      setTransferError('Invalid recipient address')
      return
    }

    try {
      setTransferError(null)
      setTransferHash(null)
      setTransferStatus('Waiting for approval in MetaMask...')

      const contract = await getContract(true)

      // Convert token amount to correct units before sending
      const amountInUnits = ethers.parseUnits(transferAmount, 18)
      const tx = await contract.transfer(transferTo, amountInUnits)

      setTransferStatus('Transaction submitted, waiting for confirmation...')
      setTransferHash(tx.hash)

      await tx.wait()

      setTransferStatus('Transfer successful!')
      setTransferTo('')
      setTransferAmount('')

      // Refresh token balance after transfer
      const updatedBalance = await contract.balanceOf(account)
      setTokenBalance(parseFloat(ethers.formatUnits(updatedBalance, 18)).toLocaleString())

    } catch (err) {
      console.error(err)
      if (err.code === 4001) {
        setTransferError('You rejected the transaction')
      } else {
        setTransferError('Transfer failed. You may not have enough tokens.')
      }
      setTransferStatus(null)
    }
  }

  const checkAddressBalance = async () => {
    if (!checkAddress) return

    if (!ethers.isAddress(checkAddress)) {
      setCheckError('Invalid address')
      return
    }

    try {
      setCheckError(null)
      setCheckedBalance(null)

      // No signer needed — just reading public data
      const contract = await getContract(false)
      const balance = await contract.balanceOf(checkAddress)
      setCheckedBalance(parseFloat(ethers.formatUnits(balance, 18)).toLocaleString())

    } catch (err) {
      console.error(err)
      setCheckError('Failed to fetch balance')
    }
  }

  return (
    <div style={styles.container}>

      <Link href="/" style={styles.backLink}>
        Back to Wallet Dashboard
      </Link>

      <h1 style={styles.title}>Okuns Token</h1>
      <p style={styles.subtitle}>OKN — Sepolia Testnet</p>

      {!account ? (
        <button style={styles.button} onClick={connectWallet} disabled={loading}>
          {loading ? 'Connecting...' : 'Connect Wallet'}
        </button>
      ) : (
        <div>

          {/* Token Info Cards */}
          <div style={styles.balanceRow}>
            <div style={styles.balanceCard}>
              <p style={styles.label}>Your Balance</p>
              <p style={styles.balanceText}>{tokenBalance}</p>
              <p style={styles.tokenSymbol}>{tokenSymbol}</p>
            </div>
            <div style={styles.balanceCard}>
              <p style={styles.label}>Total Supply</p>
              <p style={{ ...styles.balanceText, color: '#a5b4fc' }}>{totalSupply}</p>
              <p style={styles.tokenSymbol}>{tokenSymbol}</p>
            </div>
          </div>

          {/* Connected Address */}
          <div style={styles.card}>
            <p style={styles.label}>Connected Address</p>
            <p style={styles.address}>{account}</p>
          </div>

          {/* Transfer Card */}
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>Transfer Tokens</h2>

            <p style={styles.label}>Recipient Address</p>
            <input
              style={styles.input}
              type="text"
              placeholder="0x..."
              value={transferTo}
              onChange={(e) => setTransferTo(e.target.value)}
            />

            <p style={styles.label}>Amount ({tokenSymbol})</p>
            <input
              style={styles.input}
              type="number"
              placeholder="100"
              value={transferAmount}
              onChange={(e) => setTransferAmount(e.target.value)}
            />

            <button
              style={{ ...styles.button, width: '100%', marginTop: '16px' }}
              onClick={transferTokens}
            >
              Transfer {tokenSymbol}
            </button>

            {transferStatus && (
              <div style={styles.successBox}>
                <p>{transferStatus}</p>
                {transferHash && (
                  <a
                    href={`https://sepolia.etherscan.io/tx/${transferHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={styles.link}
                  >
                    View on Etherscan
                  </a>
                )}
              </div>
            )}

            {transferError && (
              <div style={styles.errorBox}>
                <p>{transferError}</p>
              </div>
            )}
          </div>

          {/* Check Any Address Balance */}
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>Check Any Wallet Balance</h2>
            <p style={styles.label}>Wallet Address</p>
            <input
              style={styles.input}
              type="text"
              placeholder="0x..."
              value={checkAddress}
              onChange={(e) => setCheckAddress(e.target.value)}
            />

            <button
              style={{ ...styles.button, width: '100%', marginTop: '16px', backgroundColor: '#7c3aed' }}
              onClick={checkAddressBalance}
            >
              Check Balance
            </button>

            {checkedBalance !== null && (
              <div style={styles.successBox}>
                <p style={styles.label}>Balance</p>
                <p style={{ color: '#4ade80', fontSize: '1.4rem', fontWeight: 'bold' }}>
                  {checkedBalance} {tokenSymbol}
                </p>
              </div>
            )}

            {checkError && (
              <div style={styles.errorBox}>
                <p>{checkError}</p>
              </div>
            )}
          </div>

        </div>
      )}
    </div>
  )
}

const styles = {
  container: {
    maxWidth: '600px',
    margin: '60px auto',
    padding: '20px',
    textAlign: 'center',
  },
  backLink: {
    color: '#888888',
    fontSize: '0.9rem',
    textDecoration: 'none',
    display: 'block',
    marginBottom: '30px',
    textAlign: 'left',
  },
  title: {
    fontSize: '2rem',
    marginBottom: '8px',
    color: '#ffffff',
  },
  subtitle: {
    color: '#6366f1',
    marginBottom: '40px',
    fontSize: '0.9rem',
    fontWeight: 'bold',
    letterSpacing: '1px',
    textTransform: 'uppercase',
  },
  button: {
    backgroundColor: '#6366f1',
    color: '#ffffff',
    border: 'none',
    padding: '14px 32px',
    borderRadius: '8px',
    fontSize: '1rem',
    cursor: 'pointer',
  },
  balanceRow: {
    display: 'flex',
    gap: '16px',
    marginBottom: '20px',
  },
  balanceCard: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    border: '1px solid #2a2a2a',
    borderRadius: '12px',
    padding: '20px',
    textAlign: 'left',
  },
  card: {
    backgroundColor: '#1a1a1a',
    border: '1px solid #2a2a2a',
    borderRadius: '12px',
    padding: '30px',
    textAlign: 'left',
    marginBottom: '20px',
  },
  cardTitle: {
    color: '#ffffff',
    marginBottom: '16px',
    fontSize: '1.2rem',
  },
  label: {
    color: '#888888',
    fontSize: '0.85rem',
    marginBottom: '6px',
  },
  balanceText: {
    color: '#4ade80',
    fontSize: '1.5rem',
    fontWeight: 'bold',
    marginTop: '8px',
  },
  tokenSymbol: {
    color: '#555555',
    fontSize: '0.85rem',
    marginTop: '4px',
  },
  address: {
    color: '#a5b4fc',
    fontSize: '0.9rem',
    wordBreak: 'break-all',
  },
  input: {
    width: '100%',
    backgroundColor: '#0f0f0f',
    border: '1px solid #2a2a2a',
    borderRadius: '8px',
    padding: '12px',
    color: '#ffffff',
    fontSize: '1rem',
    outline: 'none',
  },
  successBox: {
    marginTop: '20px',
    backgroundColor: '#052e16',
    border: '1px solid #16a34a',
    borderRadius: '8px',
    padding: '16px',
    color: '#4ade80',
    textAlign: 'left',
  },
  errorBox: {
    marginTop: '20px',
    backgroundColor: '#2d0a0a',
    border: '1px solid #dc2626',
    borderRadius: '8px',
    padding: '16px',
    color: '#f87171',
    textAlign: 'left',
  },
  link: {
    color: '#4ade80',
    fontSize: '0.9rem',
    display: 'block',
    marginTop: '8px',
  },
}