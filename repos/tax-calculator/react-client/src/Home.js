import React, { Component } from 'react';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router-dom';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardHeader from '@mui/material/CardHeader';
import CardContent from '@mui/material/CardContent';
import CardActions from '@mui/material/CardActions';

export default class Home extends Component {
  render() {
    return (
      <Card>
        <CardHeader title="Generate Payslips" />
        <CardContent>
          <Typography component="p">Select an option below to being generating payslips</Typography>
        </CardContent>
        <CardActions>
          <Button variant="contained" color="primary" component={Link} to="new-payee">
            New Payee
          </Button>
          <br />
          <Button variant="contained" color="secondary" component={Link} to="payees">
            Existing Payee
          </Button>
        </CardActions>
      </Card>
    );
  }
}
