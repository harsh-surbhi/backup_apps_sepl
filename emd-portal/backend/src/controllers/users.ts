import { Request, Response } from 'express';
import axios from 'axios';
import { executeQuery } from '../config/database';

// Search Active Directory users by email prefix
export async function searchADUsers(req: Request, res: Response) {
  const { query } = req.query;

  if (!query || typeof query !== 'string') {
    return res.status(400).json({ error: 'Query parameter is required' });
  }

  const normalizedQuery = query.trim();
  if (normalizedQuery.length < 2) {
    return res.json({ users: [], data: [] });
  }

  try {
    // Get Azure AD access token
    const tenantId = process.env.AZURE_TENANT_ID || '';
    const clientId = process.env.AZURE_CLIENT_ID || '';
    const clientSecret = process.env.AZURE_CLIENT_SECRET || '';

    const tokenUrl = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`;
    const params = new URLSearchParams();
    params.append('client_id', clientId);
    params.append('scope', 'https://graph.microsoft.com/.default');
    params.append('client_secret', clientSecret);
    params.append('grant_type', 'client_credentials');

    const tokenResponse = await axios.post(tokenUrl, params, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });

    const accessToken = tokenResponse.data.access_token;

    // Search users in Azure AD using Microsoft Graph API
    const searchQuery = normalizedQuery.toLowerCase().replace(/'/g, "''");
    const graphUrl = 'https://graph.microsoft.com/v1.0/users';
    
    const graphResponse = await axios.get(graphUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
      params: {
        $select: 'mail,userPrincipalName,displayName',
        $filter: `startsWith(mail,'${searchQuery}') or startsWith(userPrincipalName,'${searchQuery}') or startsWith(displayName,'${searchQuery}')`,
        $top: 10,
      },
    });

    // Format results
    const users = graphResponse.data.value.map((user: any) => ({
      email: user.mail || user.userPrincipalName,
      name: user.displayName,
    }));

    res.json({ users, data: users });
  } catch (error: any) {
    console.error('Error searching AD users from Graph, falling back to local users:', error.response?.data || error.message);
    try {
      const like = `%${normalizedQuery}%`;
      const localUsers: any[] = await executeQuery(
        `SELECT email, name
         FROM users
         WHERE email LIKE ? OR name LIKE ?
         ORDER BY name ASC
         LIMIT 10`,
        [like, like]
      );

      const users = localUsers
        .map((u) => ({ email: u.email, name: u.name }))
        .filter((u) => !!u.email);

      return res.json({ users, data: users, source: 'local' });
    } catch (fallbackError: any) {
      console.error('Local AD search fallback failed:', fallbackError.message);
      return res.status(500).json({ error: 'Failed to search users' });
    }
  }
}
