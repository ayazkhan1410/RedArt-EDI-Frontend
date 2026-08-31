import { createBrowserRouter } from 'react-router-dom'
import { AppLayout } from '@/layouts/AppLayout'
import { DashboardPage } from '@/pages/DashboardPage'
import { TradingPartnersPage } from '@/pages/TradingPartnersPage'
import { ProvidersPage } from '@/pages/ProvidersPage'
import { PatientsPage } from '@/pages/PatientsPage'
import { NemtTripsPage } from '@/pages/NemtTripsPage'
import { LongDistanceRulesPage } from '@/pages/LongDistanceRulesPage'
import { ClaimsPage } from '@/pages/ClaimsPage'
import { ClaimDocumentsPage } from '@/pages/ClaimDocumentsPage'
import { ServiceLinesPage } from '@/pages/ServiceLinesPage'
import { BatchesPage } from '@/pages/BatchesPage'
import { AttachmentsPage } from '@/pages/AttachmentsPage'
import { EDIFilesPage } from '@/pages/EDIFilesPage'
import { ControlNumbersPage } from '@/pages/ControlNumbersPage'
import { TransferLogsPage } from '@/pages/TransferLogsPage'
import { AcknowledgementsPage } from '@/pages/AcknowledgementsPage'
import { SFTPCredentialsPage } from '@/pages/SFTPCredentialsPage'
import { SFTPDirectoriesPage } from '@/pages/SFTPDirectoriesPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true,                  element: <DashboardPage /> },
      { path: 'trading-partners',     element: <TradingPartnersPage /> },
      { path: 'providers',            element: <ProvidersPage /> },
      { path: 'patients',             element: <PatientsPage /> },
      { path: 'nemt-trips',           element: <NemtTripsPage /> },
      { path: 'long-distance-rules',  element: <LongDistanceRulesPage /> },
      { path: 'claims',               element: <ClaimsPage /> },
      { path: 'claim-documents',      element: <ClaimDocumentsPage /> },
      { path: 'service-lines',        element: <ServiceLinesPage /> },
      { path: 'batches',              element: <BatchesPage /> },
      { path: 'attachments',          element: <AttachmentsPage /> },
      { path: 'edi-files',            element: <EDIFilesPage /> },
      { path: 'control-numbers',      element: <ControlNumbersPage /> },
      { path: 'transfer-logs',        element: <TransferLogsPage /> },
      { path: 'acknowledgements',     element: <AcknowledgementsPage /> },
      { path: 'sftp-credentials',     element: <SFTPCredentialsPage /> },
      { path: 'sftp-directories',     element: <SFTPDirectoriesPage /> },
    ],
  },
])
