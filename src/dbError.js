function formatDbError(err) {
  if (!err) return 'Unknown error';
  const c = err.code;
  if (c === 'ECONNREFUSED' || c === 'ENOTFOUND') {
    return 'Cannot connect to MySQL. Start MySQL and set DB_HOST / DB_PORT in .env.';
  }
  if (c === 'ER_ACCESS_DENIED_ERROR') {
    return (
      'MySQL rejected the login. Use DB_USER = your MySQL account (usually root), not the database name. ' +
      'DB_NAME should be the schema (e.g. medicalaisystem). DB_PASSWORD must match that user in Workbench. ' +
      'DB_PORT must match the instance (often 3306; use 3006 only if that is what Workbench shows). Restart npm after changing .env.'
    );
  }
  if (c === 'ER_BAD_DB_ERROR') {
    return 'Database missing. Import database/schema.sql into MySQL.';
  }
  if (c === 'ER_NO_SUCH_TABLE') {
    return 'Tables missing. Run database/schema.sql on your database.';
  }
  return err.message || String(c || 'database error');
}

module.exports = { formatDbError };
